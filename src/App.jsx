import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowRight, Atom, Bell, BookOpen, Check, Copy, ExternalLink, Flag,
  ChevronRight, CircleHelp, Clock3, FlaskConical, GraduationCap,
  LayoutDashboard, Leaf, LogOut, Menu, Plus, Search, Settings2, ShieldCheck, ImagePlus,
  Sparkles, Target, X, CalendarDays, Pencil, Trash2, Link2, LockKeyhole, Smartphone, Monitor, RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CountUp, navPillSpring, pageTransition, toastMotion, useDashboardMotion, useMagnet, usePanelEntrance, useTilt } from './motion/index.jsx';
import { copyTextToClipboard, detectInAppBrowser, getExternalBrowserUrl, isInAppAuthError } from './utils/inAppBrowser.js';
import { scrollPageToTop } from './utils/pageScroll.js';
import { useConfirm } from './ui/confirm.jsx';
import { getApps, initializeApp } from '@firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from '@firebase/auth';
import { startAntiCheat } from './security/antiCheat.js';
import { seal } from './security/seal.js';
const loadPracticePage = () => import('./Practice.jsx');
const PracticePage = lazy(loadPracticePage);
/*
 * Nạp trước mã của trang Luyện tập.
 *
 * Trước đây chunk này chỉ được tải đúng lúc bấm vào bài, nên lần đầu vào luôn thấy khung
 * "Đang mở kho câu hỏi…" rồi nội dung hiện ra — cảm giác trang "nháy một cái". Nạp sẵn
 * khi máy rảnh (và khi rê chuột/focus vào mục Luyện tập) giúp vào bài gần như tức thì.
 */
let practicePrefetchPromise = null;
function prefetchPracticePage() {
  if (!practicePrefetchPromise) {
    practicePrefetchPromise = loadPracticePage().catch((error) => {
      practicePrefetchPromise = null;
      console.warn('Không nạp trước được trang Luyện tập', error);
    });
  }
  return practicePrefetchPromise;
}
const QuestionAdminPage = lazy(() => import('./QuestionAdmin.jsx'));

const subjectDefaults = [
  { id: 'bio', title: 'Sinh học', subtitle: 'Sinh học 11 · BioMaster', color: 'sage', icon: 'leaf', label: 'BIOLOGY', chapters: '5 chuyên đề', lessons: 136, description: 'Quang hợp, hô hấp, tiêu hóa và hệ tuần hoàn.', url: 'https://longcaotien.github.io/on_tap_sinh_hoc/', open: true, source: 'longcaotien/on_tap_sinh_hoc' },
  { id: 'physics', title: 'Vật lý', subtitle: 'Vật lý 11 · Cuối kỳ I (2026–2027)', color: 'blue', icon: 'atom', label: 'PHYSICS', chapters: '6 chuyên đề', lessons: 91, description: 'Dao động điều hòa, sóng cơ, sóng điện từ & giao thoa (75 TN · 16 Đ/S).', url: 'https://longcaotien.github.io/on_tn_ly/', open: true, source: 'longcaotien/on_tn_ly' },
  { id: 'physicsExtra', title: 'Vật lý làm thêm', subtitle: 'Vật lý 11 · TN, Đúng/Sai & Tự luận', color: 'teal', icon: 'atom', label: 'PHYSICS+', chapters: 'Đề 2–7 + bổ sung', lessons: 167, description: 'Tổng hợp 108 câu Trắc nghiệm, 23 câu Đúng/Sai & 36 câu Tự luận/TLN có hình vẽ lại và lời giải chi tiết.', url: '', open: true, source: 'Đề ôn tập Cuối kỳ I' },
  { id: 'chem', title: 'Hóa học', subtitle: 'Hóa học 11 · Học kỳ I', color: 'coral', icon: 'flask', label: 'CHEMISTRY', chapters: 'Theo chuyên đề', lessons: 90, description: 'Trắc nghiệm và đúng – sai, có giải thích chi tiết.', url: 'https://longcaotien.github.io/on_tap_hh/', open: true, source: 'longcaotien/on_tap_hh' },
  { id: 'informatics', title: 'Tin học', subtitle: 'Tin học 11 · Cuối học kỳ I', color: 'violet', icon: 'monitor', label: 'INFORMATICS', chapters: 'Bài 9, 11, 12, 13', lessons: 40, description: 'An toàn trên Internet, cơ sở dữ liệu và CSDL quan hệ (30 TN · 2 Đ/S · 8 trả lời ngắn).', url: '', open: true, source: 'Đề cương ôn tập cuối HK1' },
];
const seedLessons = [
  { id: 'lesson-bio', subjectId: 'bio', title: 'Hệ tuần hoàn ở động vật', detail: 'Bài 10 · Ôn tập trọng tâm', kind: 'Bài học', open: true },
  { id: 'lesson-phys', subjectId: 'physics', title: 'Ôn tập Cuối kỳ 1 · Vật lý 11', detail: 'Dao động & Sóng · 75 câu trắc nghiệm · 16 đúng/sai', kind: 'Bài kiểm tra', open: true },
  { id: 'lesson-phys-extra', subjectId: 'physicsExtra', title: 'Vật lý 11 làm thêm · Đầy đủ 3 phần', detail: 'Đề 2–7 & trang bổ sung · 108 trắc nghiệm · 23 đúng/sai · 36 tự luận/TLN', kind: 'Bài tập thêm', open: true },
  { id: 'lesson-it', subjectId: 'informatics', title: 'Tin học 11 · Ôn tập Cuối học kỳ I', detail: '30 trắc nghiệm · 2 đúng/sai · 8 trả lời ngắn', kind: 'Bài kiểm tra', open: true },
  { id: 'lesson-chem', subjectId: 'chem', title: 'Hóa học 11 · Học kỳ I', detail: '80 câu trắc nghiệm · 10 câu đúng/sai', kind: 'Bài kiểm tra', open: true },
];
const SUBJECTS_KEY = 'ontap-hub-subjects-v1';
const LESSONS_KEY = 'ontap-hub-lessons-v1';
const PROGRESS_KEY = 'ontap-hub-progress-v1';
/*
 * Danh sách "bia mộ" (tombstone) của các mục đã xoá.
 *
 * `subjects` và `lessons` nằm chung document `siteConfig/content`. Nếu chỉ gỡ mục khỏi mảng thì
 * bất kỳ máy nào còn giữ bản cũ (tab chưa tải lại, điện thoại, bản deploy cũ) sẽ ghi lại và mục
 * đã xoá "sống lại". Bia mộ ghi nhớ id đã xoá trên chính thiết bị này, để mỗi lần nhận dữ liệu
 * (localStorage, tab khác, Firestore) đều áp lại trạng thái đã xoá và đẩy bản đúng lên máy chủ.
 */
const TOMBSTONE_KEY = 'ontap-hub-tombstones-v1';
function readTombstones() {
  try {
    const value = JSON.parse(localStorage.getItem(TOMBSTONE_KEY));
    const pick = (kind) => (value && value[kind] && typeof value[kind] === 'object' && !Array.isArray(value[kind]) ? value[kind] : {});
    return { subjects: pick('subjects'), lessons: pick('lessons') };
  } catch { return { subjects: {}, lessons: {} }; }
}
function writeTombstones(next) {
  try { localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(next)); } catch { /* bỏ qua khi trình duyệt chặn */ }
}
function markTombstone(kind, id) {
  if (!id) return;
  const next = readTombstones();
  next[kind][id] = Date.now();
  writeTombstones(next);
}
function clearTombstone(kind, id) {
  if (!id) return;
  const next = readTombstones();
  if (!next[kind][id]) return;
  delete next[kind][id];
  writeTombstones(next);
}
/** Áp lại trạng thái đã xoá cho các id có bia mộ trên thiết bị này. */
function applyTombstones(list, kind) {
  const map = readTombstones()[kind];
  if (!Object.keys(map).length) return list;
  return list.map((item) => (item && map[item.id] ? { ...item, open: false, removed: true } : item));
}
const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || 'admin@example.com').toLowerCase();
const USE_REALTIME_REPORTS = Boolean(import.meta.env.VITE_FIREBASE_DATABASE_URL);
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';
const USE_EMAIL_REPORTS = Boolean(EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY);

function readStore(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch { return fallback; }
}
function normalizeRecords(value, fallback, requiredFields) {
  if (!Array.isArray(value)) return fallback;
  return value.filter((item) => item && typeof item === 'object' && !Array.isArray(item) && requiredFields.every((field) => typeof item[field] === 'string'));
}
function normalizeSubjects(value) {
  const extraDefault = subjectDefaults.find((item) => item.id === 'physicsExtra');
  const list = normalizeRecords(value, subjectDefaults, ['id', 'title']).map((item) => {
    if (item.id === 'physics' && item.subtitle === 'Vật lý 11 · Sóng & Ánh sáng' && Number(item.lessons) === 40) {
      return { ...item, ...subjectDefaults[1], open: item.open ?? true };
    }
    if (item.id === 'physicsExtra' && extraDefault && Number(item.lessons) === 59 && item.subtitle === 'Vật lý 11 · Đúng/Sai & Tự luận') {
      return { ...item, ...extraDefault, open: item.open ?? true };
    }
    return item;
  });
  /*
   * Trước đây khối này tự thêm lại "Vật lý làm thêm" và "Tin học" mỗi khi chuẩn hoá dữ liệu.
   * Vì chuẩn hoá chạy cả trên dữ liệu Firestore, quản trị viên xoá môn → vòng đồng bộ kế tiếp
   * thêm lại và ghi đè lên máy chủ, nên "xóa không được". Giờ chỉ nâng cấp dữ liệu cũ
   * (map ở trên) và dùng danh sách mặc định khi chưa có dữ liệu nào.
   */
  return list;
}
function normalizeLessons(value) {
  const extraLesson = seedLessons.find((item) => item.id === 'lesson-phys-extra');
  const list = normalizeRecords(value, seedLessons, ['id', 'subjectId', 'title']).map((item) => {
    if (item.id === 'lesson-phys' && item.title === 'Sóng cơ & thông số sóng' && item.detail === 'Chương Sóng · 32 câu trắc nghiệm') {
      return { ...item, ...seedLessons[1], open: item.open ?? true };
    }
    if (item.id === 'lesson-phys-extra' && extraLesson && item.title === 'Vật lý 11 làm thêm · Đúng/Sai & Tự luận') {
      return { ...item, ...extraLesson, open: item.open ?? true };
    }
    return item;
  });
  // Như normalizeSubjects: không thêm lại bài đã bị quản trị viên xoá.
  return list;
}
function normalizeProgress(value) { return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }
/* Chuẩn hoá + áp bia mộ: dùng cho localStorage, sự kiện tab khác và snapshot Firestore. */
function normalizeSubjectsSynced(value) { return applyTombstones(normalizeSubjects(value), 'subjects'); }
function normalizeLessonsSynced(value) { return applyTombstones(normalizeLessons(value), 'lessons'); }

/*
 * Firestore Rules của `questionOverrides` chỉ chấp nhận đúng danh sách trường dưới đây
 * (`request.resource.data.keys().hasOnly([...])`). Chỉ cần gửi kèm một trường lạ —
 * ví dụ `explanationFigure` có trong 7 câu Hóa học của ngân hàng đề — là TOÀN BỘ lần ghi
 * bị từ chối, nên nút "Tạm đóng"/"Bật lại"/"Lưu câu hỏi" trông như bấm không có tác dụng.
 */
const QUESTION_OVERRIDE_FIELDS = ['id', 'subject', 'type', 'topic', 'number', 'prompt', 'options', 'answer', 'sampleAnswer', 'explanation', 'figure', 'rawHtml', 'deleted', 'topicKey', 'statements', 'items', 'maxChoices'];

/** Bỏ toàn bộ giá trị undefined (Firestore từ chối field undefined) nhưng giữ FieldValue/Timestamp. */
function stripUndefinedDeep(value) {
  if (Array.isArray(value)) return value.map((entry) => stripUndefinedDeep(entry) ?? null);
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const next = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry === undefined) continue;
      next[key] = stripUndefinedDeep(entry);
    }
    return next;
  }
  return value;
}

function buildQuestionOverridePayload(question, figure) {
  const source = { ...question, figure };
  const payload = {};
  for (const field of QUESTION_OVERRIDE_FIELDS) {
    const value = source[field];
    if (value === undefined) continue;
    payload[field] = value;
  }
  payload.deleted = Boolean(question.deleted);
  return stripUndefinedDeep(payload);
}

/** Ghi Firestore có thể treo vô hạn khi mất mạng → chặn bằng giới hạn thời gian. */
function withTimeout(promise, ms, label = 'timeout') {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error(label), { code: 'deadline-exceeded' })), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

function describeQuestionWriteError(error) {
  const code = String(error?.code || '').toLowerCase();
  const message = String(error?.message || '').toLowerCase();
  if (code.includes('permission-denied') || code.includes('permission_denied')) {
    return 'Firestore từ chối quyền ghi (permission-denied). Kiểm tra: tài khoản quản trị đã xác minh email, email khớp VITE_ADMIN_EMAIL, và Rules của questionOverrides đã được triển khai (npx firebase-tools deploy --only firestore:rules).';
  }
  if (code.includes('unauthenticated')) return 'Phiên đăng nhập Firebase đã hết hạn. Tải lại trang rồi đăng nhập lại bằng tài khoản quản trị.';
  if (code.includes('resource-exhausted') || message.includes('quota')) return 'Firestore đã hết hạn mức (resource-exhausted). Chờ hạn mức miễn phí được làm mới rồi thử lại.';
  if (code.includes('unavailable') || code.includes('network') || message.includes('offline')) return 'Không kết nối được Firestore. Thay đổi chưa được gửi lên máy chủ — kiểm tra mạng rồi thử lại.';
  if (code.includes('invalid-argument')) return 'Dữ liệu câu hỏi không hợp lệ với Firestore (invalid-argument). Tải lại trang để nhận dữ liệu mới rồi sửa lại.';
  if (error?.message) return `Không lưu được thay đổi: ${error.message}`;
  return 'Không lưu được thay đổi câu hỏi.';
}

function hasGoogleLogin(user) {
  return Boolean(user?.email && user.emailVerified && user.providerData?.some((provider) => provider.providerId === 'google.com'));
}
function useSyncedLocalState(key, fallback, normalize) {
  const [value, setValue] = useState(() => normalize(readStore(key, fallback)));

  useEffect(() => {
    function syncFromOtherTab(event) {
      if (event.key !== key) return;
      let next = fallback;
      try { next = normalize(event.newValue === null ? fallback : JSON.parse(event.newValue)); } catch { return; }
      setValue((current) => JSON.stringify(current) === JSON.stringify(next) ? current : next);
    }
    window.addEventListener('storage', syncFromOtherTab);
    return () => window.removeEventListener('storage', syncFromOtherTab);
  }, [key, normalize]);

  useEffect(() => {
    try {
      const serialized = JSON.stringify(value);
      if (localStorage.getItem(key) !== serialized) {
        localStorage.setItem(key, serialized);
        seal(key, serialized);
      }
    } catch (error) {
      console.warn(`Could not persist ${key}`, error);
    }
  }, [key, value]);

  return [value, setValue];
}
function contentSignature(subjects, lessons) { return JSON.stringify({ subjects, lessons }); }
const validEmailAddress = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
function normalizeAccessPolicy(value = {}) {
  return { mode: value && value.mode === 'allowlist' ? 'allowlist' : 'all' };
}
/**
 * Khung ảnh đại diện dùng chung cho sidebar và thanh trên.
 *
 * - Ảnh Google có thể không tải được (chặn referrer / mất mạng) → tự lùi về chữ cái đầu
 *   thay vì để khung trống.
 * - Ảnh PNG nền trong suốt được đặt trên nền trắng nên không bị "lem" màu be của khung.
 * - `Array.from(name)[0]` để không cắt đôi emoji/ký tự ngoài BMP (slice(0,1) hay làm vậy).
 */
function Avatar({ user, className = '', as: Tag = 'div', ...rest }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => { setPhotoFailed(false); }, [user?.photoURL]);
  const name = (user?.displayName || user?.email || 'A').trim();
  const initial = (Array.from(name)[0] || 'A').toUpperCase();
  const photo = user?.photoURL && !photoFailed ? user.photoURL : '';
  return <Tag className={`${className} ${photo ? 'has-photo' : 'has-initials'}`.trim()} {...rest}>
    {photo
      ? <img src={photo} alt="" referrerPolicy="no-referrer" decoding="async" onError={() => setPhotoFailed(true)} />
      : <b aria-hidden="true">{initial}</b>}
  </Tag>;
}

function IconFor({ name, size = 22, ...props }) {
  const common = { size, strokeWidth: 1.8, ...props };
  if (name === 'leaf') return <Leaf {...common} />;
  if (name === 'atom') return <Atom {...common} />;
  if (name === 'monitor') return <Monitor {...common} />;
  return <FlaskConical {...common} />;
}
function useFirebaseAuth() {
  const [auth, setAuth] = useState(null);
  const [db, setDb] = useState(null);
  const [firestoreApi, setFirestoreApi] = useState(null);
  const [storage, setStorage] = useState(null);
  const [storageApi, setStorageApi] = useState(null);
  const [realtimeDb, setRealtimeDb] = useState(null);
  const [realtimeApi, setRealtimeApi] = useState(null);
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const env = import.meta.env;
    const config = {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || undefined,
      databaseURL: env.VITE_FIREBASE_DATABASE_URL || undefined,
    };
    if ([config.apiKey, config.authDomain, config.projectId, config.appId].some((item) => !item)) { setReady(true); return; }
    try {
      const app = getApps().length ? getApps()[0] : initializeApp(config);
      const firebaseAuth = getAuth(app);
      setAuth(firebaseAuth);
      import('@firebase/firestore').then((firestore) => {
        let firestoreDb;
        try {
          // Một số mạng (trường học, proxy, nhà mạng) chặn WebChannel; tự chuyển sang long-polling để vẫn gửi được.
          firestoreDb = firestore.initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
        } catch {
          firestoreDb = firestore.getFirestore(app);
        }
        setDb(firestoreDb);
        setFirestoreApi(firestore);
      }).catch((error) => { console.error('Firestore SDK failed to load', error); });
      if (config.databaseURL) {
        import('@firebase/database').then((databaseModule) => {
          setRealtimeDb(databaseModule.getDatabase(app, config.databaseURL));
          setRealtimeApi(databaseModule);
        }).catch((error) => { console.error('Realtime Database SDK failed to load', error); });
      }
      if (config.storageBucket) {
        import('@firebase/storage').then((storageModule) => {
          setStorage(storageModule.getStorage(app));
          setStorageApi(storageModule);
        }).catch((error) => { console.error('Firebase Storage SDK failed to load', error); });
      }
      return onAuthStateChanged(firebaseAuth, (currentUser) => { setUser(currentUser); setReady(true); });
    } catch (error) { console.error('Firebase init failed', error); setReady(true); }
  }, []);
  return { auth, db, firestoreApi, storage, storageApi, realtimeDb, realtimeApi, user, setUser, ready };
}

function App() {
  const [subjects, setSubjects] = useSyncedLocalState(SUBJECTS_KEY, subjectDefaults, normalizeSubjectsSynced);
  const [lessons, setLessons] = useSyncedLocalState(LESSONS_KEY, seedLessons, normalizeLessonsSynced);
  const [progress, setProgress] = useSyncedLocalState(PROGRESS_KEY, {}, normalizeProgress);
  const [page, setPage] = useState(() => window.location.pathname.endsWith('/admin.html') ? 'admin' : 'home');
  const [practiceSubject, setPracticeSubject] = useState('biology');
  const [practiceType, setPracticeType] = useState('all');
  const [practiceLessonQuestions, setPracticeLessonQuestions] = useState([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Tất cả');
  const [modal, setModal] = useState('');
  const [pendingPractice, setPendingPractice] = useState(null);
  const [toast, setToast] = useState('');
  const [editing, setEditing] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showBrowserGuide, setShowBrowserGuide] = useState(false);
  const [inAppBannerDismissed, setInAppBannerDismissed] = useState(false);
  const inAppBrowser = useMemo(() => detectInAppBrowser(), []);
  const [syncStatus, setSyncStatus] = useState('connecting');
  const [remoteReady, setRemoteReady] = useState(false);
  const [questionOverrides, setQuestionOverrides] = useState([]);
  const [questionReports, setQuestionReports] = useState([]);
  const [accessPolicy, setAccessPolicy] = useState({ mode: 'all' });
  const [accessPolicyReady, setAccessPolicyReady] = useState(false);
  const [accessPolicyError, setAccessPolicyError] = useState('');
  const [accessEntries, setAccessEntries] = useState([]);
  const [accessCheckReady, setAccessCheckReady] = useState(false);
  const [activeUsers, setActiveUsers] = useState([]);
  const [activeUsersError, setActiveUsersError] = useState('');
  const [cloudContentError, setCloudContentError] = useState('');
  const [updateVersion, setUpdateVersion] = useState('');
  const latestContent = useRef({ subjects, lessons });
  const remoteSignature = useRef(null);
  const remoteListening = useRef(false);
  const writeSequence = useRef(0);
  const currentPageRef = useRef(page);
  const pageContentRef = useRef(null);
  const presenceHeartbeatRef = useRef(null);
  currentPageRef.current = page;
  const confirm = useConfirm();
  usePanelEntrance(pageContentRef, page, { enabled: accessPolicyReady && accessCheckReady });
  const { auth, db, firestoreApi, storage, storageApi, realtimeDb, realtimeApi, user, setUser, ready: authReady } = useFirebaseAuth();
  const admin = user?.email?.toLowerCase() === ADMIN_EMAIL || user?.email === 'preview@ontap.local';
  const firestoreAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL && user?.emailVerified === true;
  const signedInEmail = String(user?.email || '').trim().toLowerCase();
  const ownAccessEntry = accessEntries.find((entry) => String(entry.email || '').toLowerCase() === signedInEmail);
  const isEmailBlocked = ownAccessEntry?.decision === 'block';
  const isEmailAllowed = ownAccessEntry?.decision === 'allow';
  const accessDenied = !admin && (isEmailBlocked || (accessPolicy.mode === 'allowlist' && (!signedInEmail || !isEmailAllowed)));

  useEffect(() => { latestContent.current = { subjects, lessons }; }, [subjects, lessons]);
  useEffect(() => {
    let stopped = false;
    let knownVersion = '';
    const manifestUrl = new URL('build-info.json', window.location.href);
    async function checkForRelease() {
      try {
        manifestUrl.searchParams.set('_', String(Date.now()));
        const response = await fetch(manifestUrl, { cache: 'no-store' });
        if (!response.ok) return;
        const manifest = await response.json();
        const version = typeof manifest.version === 'string' ? manifest.version : '';
        if (!version || stopped) return;
        if (!knownVersion) { knownVersion = version; return; }
        if (knownVersion !== version) setUpdateVersion(version);
      } catch { /* Offline: continue using the currently loaded release. */ }
    }
    checkForRelease();
    const interval = window.setInterval(checkForRelease, 60_000);
    window.addEventListener('focus', checkForRelease);
    return () => { stopped = true; window.clearInterval(interval); window.removeEventListener('focus', checkForRelease); };
  }, []);
  useEffect(() => {
    if (!updateVersion || page === 'practice') return undefined;
    const timer = window.setTimeout(() => applyReleaseUpdate(updateVersion), 1000);
    return () => window.clearTimeout(timer);
  }, [updateVersion, page]);
  useEffect(() => {
    if (!authReady) return;
    if (!db) {
      remoteListening.current = false;
      setSyncStatus('local');
      setRemoteReady(true);
      return;
    }

    if (!firestoreApi) {
      remoteListening.current = false;
      setSyncStatus('connecting');
      return;
    }
    const { doc, onSnapshot, serverTimestamp, setDoc } = firestoreApi;
    remoteListening.current = false;
    setRemoteReady(false);
    setSyncStatus('connecting');
    const contentRef = doc(db, 'siteConfig', 'content');
    const unsubscribe = onSnapshot(contentRef, { includeMetadataChanges: true }, (snapshot) => {
      remoteListening.current = true;
      if (!snapshot.exists() && snapshot.metadata.fromCache) {
        setSyncStatus('offline');
        setRemoteReady(false);
        return;
      }
      if (!snapshot.exists()) {
        setRemoteReady(true);
        if (!firestoreAdmin) { setSyncStatus('missing'); return; }
        const initial = latestContent.current;
        const signature = contentSignature(initial.subjects, initial.lessons);
        remoteSignature.current = signature;
        setSyncStatus('saving');
        setDoc(contentRef, { ...initial, updatedAt: serverTimestamp() })
          .then(() => setSyncStatus('synced'))
          .catch((error) => { console.error('Firestore initial sync failed', error); setSyncStatus('error'); });
        return;
      }

      const data = snapshot.data();
      const rawSubjects = normalizeSubjects(data.subjects);
      const rawLessons = normalizeLessons(data.lessons);
      const nextSubjects = applyTombstones(rawSubjects, 'subjects');
      const nextLessons = applyTombstones(rawLessons, 'lessons');
      const signature = contentSignature(nextSubjects, nextLessons);
      remoteSignature.current = signature;
      if (firestoreAdmin && contentSignature(rawSubjects, rawLessons) !== signature) {
        // Máy khác (tab/bản cũ còn mở) vừa ghi đè làm mục đã xoá sống lại → đẩy lại bản có đánh dấu xoá.
        setDoc(contentRef, { subjects: nextSubjects, lessons: nextLessons, updatedAt: serverTimestamp() })
          .catch((error) => console.error('Firestore tombstone re-write failed', error));
      }
      setSubjects((current) => JSON.stringify(current) === JSON.stringify(nextSubjects) ? current : nextSubjects);
      setLessons((current) => JSON.stringify(current) === JSON.stringify(nextLessons) ? current : nextLessons);
      setRemoteReady(true);
      setSyncStatus(snapshot.metadata.fromCache ? 'offline' : snapshot.metadata.hasPendingWrites ? 'saving' : 'synced');
    }, (error) => {
      console.error('Firestore live sync failed', error);
      setRemoteReady(true);
      setSyncStatus('error');
    });
    return unsubscribe;
  }, [db, firestoreApi, authReady, firestoreAdmin, setSubjects, setLessons]);

  useEffect(() => {
    if (!db || !firestoreApi || !authReady || !firestoreAdmin || !remoteReady || !remoteListening.current) return;
    const { doc, serverTimestamp, setDoc } = firestoreApi;
    const signature = contentSignature(subjects, lessons);
    if (signature === remoteSignature.current) return;
    const sequence = ++writeSequence.current;
    const contentRef = doc(db, 'siteConfig', 'content');
    setSyncStatus('saving');
    setDoc(contentRef, { subjects, lessons, updatedAt: serverTimestamp() })
      .then(() => {
        if (sequence !== writeSequence.current) return;
        remoteSignature.current = signature;
        setSyncStatus('synced');
      })
      .catch((error) => {
        if (sequence !== writeSequence.current) return;
        console.error('Firestore content save failed', error);
        setSyncStatus('error');
        setToast('Đã lưu trên thiết bị, nhưng chưa đồng bộ lên máy chủ. Kiểm tra Firestore Rules và tài khoản quản trị.');
      });
  }, [db, firestoreApi, authReady, firestoreAdmin, remoteReady, subjects, lessons]);

  useEffect(() => {
    const shouldListen = page === 'admin' ? firestoreAdmin : page === 'practice' && practiceLessonQuestions.length === 0;
    /*
     * Không xoá `questionOverrides` khi tạm thời không nghe (rời trang Luyện tập rồi vào
     * lại, hoặc bài có bộ câu riêng): giữ bản gần nhất để lần vào sau vẽ luôn đúng nội
     * dung, không phải hiện đề gốc rồi "nháy" đổi sang bản đã sửa khi Firestore trả về.
     * Chỉ khi chưa cấu hình Firestore mới thật sự rỗng.
     */
    if (!db || !firestoreApi) { setQuestionOverrides([]); return; }
    if (!shouldListen) return;
    const { collection, onSnapshot, query, where } = firestoreApi;
    const overrides = collection(db, 'questionOverrides');
    // Learners only need overrides for the active subject; keep the full collection read for admins.
    const source = page === 'admin' ? overrides : query(overrides, where('subject', '==', practiceSubject));
    return onSnapshot(source, (snapshot) => {
      setQuestionOverrides(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id })));
      setCloudContentError('');
    }, (error) => {
      console.error('Question override listener failed', error);
      setCloudContentError('Không đọc được câu hỏi cloud. Kiểm tra kết nối Firestore và Rules.');
    });
  }, [db, firestoreApi, page, firestoreAdmin, practiceSubject, practiceLessonQuestions.length]);

  useEffect(() => {
    if (!authReady) return;
    if (!db || !firestoreApi) {
      setAccessPolicyReady(true);
      setAccessPolicyError('Firebase Firestore chưa được cấu hình; danh sách truy cập chưa thể đồng bộ.');
      return;
    }
    const { doc, getDoc, onSnapshot } = firestoreApi;
    setAccessPolicyReady(false);
    setAccessPolicyError('');
    let active = true;
    const unsubscribe = onSnapshot(doc(db, 'siteConfig', 'accessMode'), async (snapshot) => {
      if (snapshot.exists()) {
        setAccessPolicy(normalizeAccessPolicy(snapshot.data()));
        setAccessPolicyReady(true);
        setAccessPolicyError('');
        return;
      }
      if (firestoreAdmin) {
        try {
          const legacy = await getDoc(doc(db, 'siteConfig', 'access'));
          if (active) setAccessPolicy(normalizeAccessPolicy(legacy.exists() ? legacy.data() : {}));
        } catch (error) { console.warn('Could not read the legacy access mode during admin migration', error); }
      } else setAccessPolicy({ mode: 'all' });
      if (active) { setAccessPolicyReady(true); setAccessPolicyError(''); }
    }, (error) => {
      console.error('Access policy listener failed', error);
      if (!active) return;
      setAccessPolicyReady(true);
      setAccessPolicyError('Không đọc được chính sách truy cập. Đang mở trang theo chế độ mặc định; kiểm tra Firestore Rules.');
    });
    return () => { active = false; unsubscribe(); };
  }, [db, firestoreApi, authReady, firestoreAdmin]);

  useEffect(() => {
    if (!authReady) return;
    if (!db || !firestoreApi) {
      setAccessEntries([]);
      setAccessCheckReady(true);
      return;
    }
    const { collection, doc, getDoc, onSnapshot, query, where } = firestoreApi;
    const entriesRef = collection(db, 'accessEntries');
    if (firestoreAdmin) {
      let active = true;
      setAccessCheckReady(false);
      const unsubscribe = onSnapshot(entriesRef, async (snapshot) => {
        if (!active) return;
        if (snapshot.size) {
          setAccessEntries(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id })));
          setAccessCheckReady(true);
          return;
        }
        try {
          const legacy = await getDoc(doc(db, 'siteConfig', 'access'));
          if (!active) return;
          const data = legacy.exists() ? legacy.data() : {};
          const migrated = new Map();
          (Array.isArray(data.allowedEmails) ? data.allowedEmails : []).forEach((email) => {
            const value = String(email).trim();
            if (validEmailAddress(value)) migrated.set(value.toLowerCase(), { email: value, decision: 'allow', id: encodeURIComponent(value.toLowerCase()) });
          });
          (Array.isArray(data.blockedEmails) ? data.blockedEmails : []).forEach((email) => {
            const value = String(email).trim();
            if (validEmailAddress(value)) migrated.set(value.toLowerCase(), { email: value, decision: 'block', id: encodeURIComponent(value.toLowerCase()) });
          });
          setAccessEntries([...migrated.values()]);
        } catch (error) { console.warn('Could not load legacy access lists for admin migration', error); }
        if (active) setAccessCheckReady(true);
      }, (error) => {
        console.error('Access entries listener failed', error);
        if (!active) return;
        setAccessEntries([]);
        setAccessCheckReady(true);
        setAccessPolicyError('Không đọc được danh sách email; kiểm tra Firestore Rules đã được triển khai.');
      });
      return () => { active = false; unsubscribe(); };
    }
    const email = String(user?.email || '').trim();
    if (!email) {
      setAccessEntries([]);
      setAccessCheckReady(true);
      return;
    }
    setAccessCheckReady(false);
    return onSnapshot(query(entriesRef, where('email', '==', email)), (snapshot) => {
      setAccessEntries(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id })));
      setAccessCheckReady(true);
    }, (error) => {
      console.warn('Could not check signed-in email access', error);
      setAccessEntries([]);
      setAccessCheckReady(true);
    });
  }, [db, firestoreApi, authReady, firestoreAdmin, user?.email]);

  useEffect(() => {
    if (!authReady || !db || !firestoreApi || !user?.uid || !user.email || user.email === 'preview@ontap.local' || accessDenied) {
      presenceHeartbeatRef.current = null;
      return;
    }
    const { doc, serverTimestamp, setDoc } = firestoreApi;
    const sessionRef = doc(db, 'activeSessions', user.uid);
    const heartbeat = () => {
      if (document.visibilityState === 'hidden') return;
      setDoc(sessionRef, { email: user.email, page: currentPageRef.current, lastSeen: serverTimestamp() })
        .catch((error) => console.warn('Could not update user presence history', error));
    };
    presenceHeartbeatRef.current = heartbeat;
    heartbeat();
    const timer = window.setInterval(heartbeat, 60_000);
    const onVisibilityChange = () => { if (document.visibilityState === 'visible') heartbeat(); };
    document.addEventListener('visibilitychange', onVisibilityChange);
    // Keep activeSessions/{uid} persisted in Firestore after tab close/logout so admin can view & manage past users.
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      presenceHeartbeatRef.current = null;
    };
  }, [authReady, db, firestoreApi, user?.uid, user?.email, accessDenied]);
  useEffect(() => { presenceHeartbeatRef.current?.(); }, [page]);

  useEffect(() => {
    const url = import.meta.env.VITE_SECURITY_URL;
    if (!url || admin || accessDenied || !user?.getIdToken) return undefined;
    // Lệnh chặn được Worker ghi vào Firestore; listener accessEntries sẽ tự hiện màn hình bị chặn.
    return startAntiCheat({ url, user, sealedKeys: [PROGRESS_KEY], onBanned: () => setToast('Tài khoản đã bị chặn do vi phạm quy định.') });
  }, [user, admin, accessDenied]);

  useEffect(() => {
    if (!firestoreAdmin || !db || !firestoreApi) { setActiveUsers([]); setActiveUsersError(''); return; }
    const { collection, onSnapshot } = firestoreApi;
    return onSnapshot(collection(db, 'activeSessions'), (snapshot) => {
      setActiveUsers(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id })));
      setActiveUsersError('');
    }, (error) => {
      console.error('User history listener failed', error);
      setActiveUsers([]);
      setActiveUsersError('Không tải được lịch sử email người dùng. Kiểm tra Firestore Rules.');
    });
  }, [db, firestoreApi, firestoreAdmin]);

  useEffect(() => {
    if (!firestoreAdmin || (USE_REALTIME_REPORTS && (!realtimeDb || !realtimeApi))) { setQuestionReports([]); return; }
    if (USE_REALTIME_REPORTS && realtimeDb && realtimeApi) {
      const { ref, query, orderByChild, limitToLast, onValue } = realtimeApi;
      const latestReports = query(ref(realtimeDb, 'questionReports'), orderByChild('createdAt'), limitToLast(100));
      return onValue(latestReports, (snapshot) => {
        const values = snapshot.val() || {};
        const entries = Object.entries(values).map(([id, data]) => ({ ...data, id })).reverse();
        setQuestionReports(entries);
      }, (error) => {
        console.error('Realtime Database reports listener failed', error);
        setCloudContentError('Không đọc được báo cáo từ Realtime Database. Kiểm tra Database Rules và URL database.');
      });
    }
    if (!db || !firestoreApi) { setQuestionReports([]); return; }
    const { collection, limit, onSnapshot, orderBy, query } = firestoreApi;
    const latestReports = query(collection(db, 'questionReports'), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(latestReports, (snapshot) => {
      const entries = snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }));
      setQuestionReports(entries);
    }, (error) => {
      console.error('Question report listener failed', error);
      setCloudContentError('Không đọc được báo cáo. Kiểm tra quyền quản trị trong Firestore Rules.');
    });
  }, [db, firestoreApi, firestoreAdmin, realtimeDb, realtimeApi]);

  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 2800); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    if (page !== 'admin' || !authReady || admin) return;
    setAuthError(user
      ? `Tài khoản ${user.email || 'này'} chưa có quyền quản trị. Hãy dùng email đã khai báo trong VITE_ADMIN_EMAIL.`
      : auth ? '' : 'Trang quản trị cần cấu hình Firebase Authentication trước khi đăng nhập.');
    setModal('login');
  }, [page, authReady, admin, user, auth]);
  useEffect(() => {
    const onHistory = () => setPage(window.location.pathname.endsWith('/admin.html') ? 'admin' : 'home');
    window.addEventListener('popstate', onHistory);
    return () => window.removeEventListener('popstate', onHistory);
  }, []);
  useEffect(() => {
    const onShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        document.querySelector('.search-box input')?.focus();
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  /*
   * Môn/bài bị xoá được đánh dấu `removed: true` thay vì gỡ khỏi mảng.
   *
   * Lý do: dữ liệu môn học nằm trong CÙNG một document Firestore với `lessons`
   * (siteConfig/content). Nếu chỉ gỡ khỏi mảng thì bất kỳ bản đang mở cũ (tab khác,
   * điện thoại chưa tải lại) hay một snapshot cũ đều có thể ghi đè và làm môn đã xoá
   * "sống lại". Giữ lại bản ghi đánh dấu đã xoá giúp thao tác xoá luôn thắng.
   * Mọi nơi hiển thị cho người học đều lọc qua `open: true` và `!removed` (xem `visibleSubjects`,
   * `openSubjects`, `activeLessons`) nên môn/bài đã xoá không lộ ra.
   */
  const visibleSubjects = useMemo(() => subjects.filter((subject) => !subject.removed), [subjects]);
  const removedSubjects = useMemo(() => subjects.filter((subject) => subject.removed), [subjects]);
  const visibleLessons = useMemo(() => lessons.filter((lesson) => !lesson.removed), [lessons]);
  const removedLessons = useMemo(() => lessons.filter((lesson) => lesson.removed), [lessons]);
  const openSubjects = useMemo(() => subjects.filter((subject) => subject.open && !subject.removed), [subjects]);
  const filteredSubjects = useMemo(() => openSubjects.filter((subject) => {
    const matchesText = `${subject.title} ${subject.subtitle} ${subject.description}`.toLowerCase().includes(query.toLowerCase());
    return matchesText;
  }), [openSubjects, query]);
  const activeLessons = lessons.filter((lesson) => lesson.open && !lesson.removed && openSubjects.some((subject) => subject.id === lesson.subjectId));
  /*
   * Danh sách môn truyền sang trang Luyện tập. Trước đây tính inline trong JSX nên mỗi
   * lần App re-render lại tạo mảng mới → Practice tính lại toàn bộ câu hỏi/đề bài.
   * useMemo giữ nguyên identity, chỉ đổi khi danh sách môn thật sự thay đổi.
   */
  const allowedPracticeSubjects = useMemo(
    () => openSubjects
      .filter((subject) => ['bio', 'biology', 'physics', 'physicsExtra', 'chem', 'chemistry', 'informatics'].includes(subject.id))
      .map((subject) => ({ bio: 'biology', chem: 'chemistry' })[subject.id] || subject.id),
    [openSubjects],
  );
  // Số câu thật sự đang mở: chỉ tính các môn đang bật. Trước đây menu ghi cứng 524
  // nên tắt/xoá môn vẫn thấy 524 câu, gây hiểu nhầm.
  const totalQuestions = openSubjects.reduce((sum, subject) => sum + Number(subject.lessons || 0), 0);
  const completed = Object.values(progress).reduce((sum, count) => sum + Number(count || 0), 0);
  const overall = totalQuestions ? Math.min(100, Math.round((completed / totalQuestions) * 100)) : 0;

  useEffect(() => {
    if (!practicePrefetchPromise && typeof window !== 'undefined') {
      const idle = window.requestIdleCallback || ((cb) => window.setTimeout(cb, 1600));
      const cancelIdle = window.cancelIdleCallback || window.clearTimeout;
      const id = idle(() => { prefetchPracticePage(); }, { timeout: 3000 });
      return () => cancelIdle(id);
    }
    return undefined;
  }, []);

  function applyReleaseUpdate(version = updateVersion) {
    if (!version) return;
    const refreshedUrl = new URL(window.location.href);
    refreshedUrl.searchParams.set('_release', version);
    window.location.replace(refreshedUrl.href);
  }
  function goTo(nextPage) {
    const directory = new URL('.', window.location.href).pathname;
    const destination = nextPage === 'admin' ? `${directory}admin.html` : directory;
    if (window.location.pathname !== destination) window.history.pushState({}, '', destination);
    setPage(nextPage);
    setMobileNav(false);
    /*
     * Về đầu trang NGAY khi đổi trang (không dùng cuộn mượt).
     * Trước đây desktop cuộn mượt trong lúc nội dung trang cũ bị thay bằng trang mới:
     * trình duyệt vừa chạy animation cuộn vừa dựng lại DOM → thấy rõ một cú "nháy/khựng".
     * Dùng helper vì OverlayScrollbars biến <body> thành khung cuộn thật (window.scrollTo
     * không có tác dụng trong trường hợp đó).
     */
    scrollPageToTop('auto');
  }
  function launchPractice(subjectId, type = 'all', lessonQuestions = [], progressSubjectId = '') {
    const bankSubjectId = ({ bio: 'biology', chem: 'chemistry' })[subjectId] || subjectId;
    const subject = subjects.find((item) => ({ bio: 'biology', chem: 'chemistry' })[item.id] === bankSubjectId || item.id === bankSubjectId);
    if (!subject || subject.removed || !subject.open || !['biology', 'physics', 'physicsExtra', 'chemistry', 'informatics'].includes(bankSubjectId)) {
      setToast(
        !subject ? 'Môn học này chưa có kho câu hỏi được tích hợp.'
          : subject.removed ? `Môn ${subject.title} đã bị xóa khỏi danh sách.`
            : `Môn ${subject.title} đang tạm khóa.`
      );
      return false;
    }
    if (progressSubjectId) {
      const progressSubject = subjects.find((item) => item.id === progressSubjectId);
      if (progressSubject) setProgress((current) => ({ ...current, [progressSubject.id]: Math.min(Number(progressSubject.lessons || 0), Number(current[progressSubject.id] || 0) + 1) }));
    }
    setPracticeSubject(bankSubjectId);
    setPracticeType(type);
    setPracticeLessonQuestions(lessonQuestions);
    goTo('practice');
    return true;
  }
  function openPractice(subjectId = 'biology', type = 'all', lessonQuestions = [], progressSubjectId = '') {
    if (!hasGoogleLogin(user)) {
      setPendingPractice({ subjectId, type, lessonQuestions, progressSubjectId });
      setAuthError('Đăng nhập bằng tài khoản Google/Gmail để vào khu vực kiểm tra và ôn tập.');
      setModal('login');
      return false;
    }
    return launchPractice(subjectId, type, lessonQuestions, progressSubjectId);
  }
  function openPracticeHub() {
    const current = subjects.find((item) => ({ bio: 'biology', chem: 'chemistry' })[item.id] === practiceSubject || item.id === practiceSubject);
    const firstOpen = subjects.find((item) => !item.removed && item.open && ['bio', 'biology', 'physics', 'physicsExtra', 'chem', 'chemistry', 'informatics'].includes(item.id));
    if (current?.open && !current.removed) return openPractice(practiceSubject);
    if (firstOpen) return openPractice(firstOpen.id);
    setToast('Hiện chưa có môn học nào đang mở.');
    return false;
  }
  async function googleLogin() {
    if (!auth) { setAuthError('Chưa có cấu hình Firebase. Hãy thêm các biến VITE_FIREBASE_* theo README để bật đăng nhập Google.'); return; }
    try {
      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      if (!hasGoogleLogin(credential.user)) { setAuthError('Hãy đăng nhập bằng tài khoản Google/Gmail để tiếp tục.'); return; }
      setUser(credential.user);
      setModal('');
      setToast('Đăng nhập Google thành công');
      const nextPractice = pendingPractice;
      if (nextPractice) {
        setPendingPractice(null);
        launchPractice(nextPractice.subjectId, nextPractice.type, nextPractice.lessonQuestions, nextPractice.progressSubjectId);
      }
    } catch (error) {
      if (isInAppAuthError(error)) {
        setShowBrowserGuide(true);
        setAuthError(`Trình duyệt hiện tại không hỗ trợ đăng nhập Google. Hãy mở trang bằng ${inAppBrowser.platform === 'ios' ? 'Safari hoặc Chrome' : 'Chrome'} theo hướng dẫn bên trên.`);
      } else if (error.code === 'auth/popup-closed-by-user') {
        setAuthError('Cửa sổ đăng nhập đã đóng.');
      } else if (error.code === 'auth/cancelled-popup-request') {
        setAuthError('Yêu cầu đăng nhập trước đó đã bị hủy. Vui lòng thử lại.');
      } else if (error.code === 'auth/unauthorized-domain') {
        setAuthError('Tên miền hiện tại chưa được cấp phép đăng nhập Google trong cấu hình Firebase.');
      } else {
        setAuthError(`Không thể đăng nhập: ${error.message}`);
      }
    }
  }
  function previewLogin() { setUser({ email: 'preview@ontap.local', displayName: 'Admin bản xem trước', photoURL: '' }); setModal(''); setAuthError(''); setToast('Đã vào chế độ quản trị bản xem trước'); }
  async function logout() { if (auth) await signOut(auth); setUser(null); goTo('home'); setToast('Đã đăng xuất'); }
  function saveSubject(form) {
    if (editing) { clearTombstone('subjects', editing.id); setSubjects((current) => current.map((item) => item.id === editing.id ? { ...item, ...form, removed: false } : item)); }
    else setSubjects((current) => [...current, { ...form, id: `custom-${Date.now()}`, color: 'blue', icon: 'flask', label: 'MÔN HỌC', open: true, source: 'Liên kết do quản trị viên thêm' }]);
    setModal(''); setEditing(null); setToast(editing ? 'Đã lưu thay đổi' : 'Đã thêm môn học');
  }
  async function uploadStudyImage(file, folder) {
    if (!file) return '';
    if (!file.type.startsWith('image/')) throw new Error('Chỉ chấp nhận tệp hình ảnh.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Ảnh tối đa 5 MB.');
    if (!storage || !storageApi || !firestoreAdmin) throw new Error('Chưa bật Firebase Storage hoặc tài khoản chưa có quyền quản trị.');
    const { ref, uploadBytes, getDownloadURL } = storageApi;
    const fileId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const imageRef = ref(storage, `study-images/${folder}/${fileId}`);
    await uploadBytes(imageRef, file, { contentType: file.type, cacheControl: 'public,max-age=31536000,immutable' });
    return getDownloadURL(imageRef);
  }
  async function saveLesson(form) {
    try {
      const imageUrl = form.imageFile ? await uploadStudyImage(form.imageFile, 'lessons') : form.imageUrl || '';
      const questions = await Promise.all((form.questions || []).map(async (question, index) => {
        const questionImageUrl = question.imageFile ? await uploadStudyImage(question.imageFile, 'lesson-questions') : question.imageUrl || '';
        const { imageFile, ...questionData } = question;
        return { ...questionData, id: question.id || `lesson-q-${Date.now()}-${index}`, imageUrl: questionImageUrl };
      }));
      const { imageFile, ...lessonData } = form;
      const saved = { ...lessonData, imageUrl, questions };
      if (editing) { clearTombstone('lessons', editing.id); setLessons((current) => current.map((item) => item.id === editing.id ? { ...item, ...saved, removed: false } : item)); }
      else setLessons((current) => [{ ...saved, id: `lesson-${Date.now()}`, open: true }, ...current]);
      setModal(''); setEditing(null); setToast(editing ? 'Đã cập nhật bài và nội dung' : 'Đã tạo bài cùng nội dung câu hỏi');
    } catch (error) {
      setToast(error.message || 'Không thể lưu bài học');
      throw error;
    }
  }
  async function saveQuestion(question, imageFile, successMessage = 'Đã lưu câu hỏi; người học sẽ nhận nội dung mới ngay khi kết nối.') {
    if (!firestoreAdmin) {
      throw new Error('Tài khoản hiện tại chưa có quyền ghi câu hỏi. Đăng nhập bằng đúng email quản trị đã xác minh (VITE_ADMIN_EMAIL) rồi thử lại.');
    }
    if (!db || !firestoreApi) throw new Error('Chưa kết nối được Firestore. Kiểm tra mạng và cấu hình Firebase rồi thử lại.');
    const id = String(question?.id || '').trim();
    if (!id) throw new Error('Câu hỏi thiếu mã định danh (id) nên chưa thể lưu.');
    const { doc, serverTimestamp, setDoc } = firestoreApi;
    let figure = question.figure || null;
    if (imageFile) {
      const imageUrl = await uploadStudyImage(imageFile, 'questions');
      figure = { kind: 'image', url: imageUrl };
    } else if (question.imageUrl) {
      figure = { kind: 'image', url: question.imageUrl };
    }
    // Chỉ gửi đúng bộ trường mà Firestore Rules cho phép; trường lạ sẽ làm hỏng cả lần ghi.
    const payload = { ...buildQuestionOverridePayload(question, figure), updatedAt: serverTimestamp() };
    try {
      await withTimeout(setDoc(doc(db, 'questionOverrides', id), payload), 20_000);
      setToast(successMessage);
    } catch (error) {
      console.error('Question override save failed', error);
      // Mất mạng: Firestore vẫn xếp thay đổi vào hàng đợi cục bộ và sẽ gửi lại sau.
      if (String(error?.code || '').includes('deadline-exceeded')) {
        setToast('Đã ghi thay đổi trên thiết bị nhưng máy chủ chưa xác nhận (mạng chậm). Kiểm tra lại sau ít giây.');
        return payload;
      }
      throw new Error(describeQuestionWriteError(error));
    }
    return payload;
  }
  async function reportQuestion(question, reason, details) {
    const email = String(user?.email || '').trim().slice(0, 254);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email không hợp lệ. Kiểm tra địa chỉ email rồi thử lại.');
    const report = {
      questionId: String(question.id).slice(0, 180),
      subject: String(question.subject || '').slice(0, 40),
      topic: String(question.topic || '').slice(0, 180),
      prompt: String(question.prompt || '').replace(/<[^>]*>/g, '').slice(0, 1200),
      reason: String(reason).slice(0, 80),
      details: String(details || '').slice(0, 1200),
      ...(email ? { reporterEmail: email } : {}),
      status: 'open',
    };
    let timer;
    try {
      const submit = async () => {
        if (USE_EMAIL_REPORTS) {
          const controller = new AbortController();
          const requestTimer = setTimeout(() => controller.abort(), 12000);
          let emailResponse;
          try {
            emailResponse = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                service_id: EMAILJS_SERVICE_ID,
                template_id: EMAILJS_TEMPLATE_ID,
                user_id: EMAILJS_PUBLIC_KEY,
                template_params: {
                  question_id: report.questionId,
                  subject: report.subject,
                  topic: report.topic,
                  prompt: report.prompt,
                  reason: report.reason,
                  details: report.details || '(Không có mô tả thêm)',
                  email: report.reporterEmail || '',
                  reported_at: new Date().toLocaleString('vi-VN'),
                  site_url: `${window.location.origin}${window.location.pathname}`,
                },
              }),
            });
          } finally { clearTimeout(requestTimer); }
          if (!emailResponse.ok) {
            const serviceMessage = (await emailResponse.text()).slice(0, 300);
            throw Object.assign(new Error(`Email service returned ${emailResponse.status}: ${serviceMessage}`), { code: 'emailjs-rejected' });
          }
          // Keep an in-app admin copy when RTDB is configured; email remains the primary delivery.
          if (USE_REALTIME_REPORTS && realtimeDb && realtimeApi) {
            const { ref, push, set, serverTimestamp } = realtimeApi;
            set(push(ref(realtimeDb, 'questionReports')), { ...report, createdAt: serverTimestamp() })
              .catch((archiveError) => console.warn('Email sent, but the in-app report archive could not be written', archiveError));
          }
          return;
        }
        if (USE_REALTIME_REPORTS && realtimeDb && realtimeApi) {
          const { ref, push, set, serverTimestamp } = realtimeApi;
          const reportRef = push(ref(realtimeDb, 'questionReports'));
          await set(reportRef, { ...report, createdAt: serverTimestamp() });
        } else if (!USE_REALTIME_REPORTS && db && firestoreApi) {
          const { addDoc, collection, serverTimestamp } = firestoreApi;
          await addDoc(collection(db, 'questionReports'), { ...report, createdAt: serverTimestamp() });
        } else {
          throw new Error('Chưa kết nối dịch vụ nhận báo cáo. Cấu hình Firebase Realtime Database URL để gửi báo cáo trực tiếp.');
        }
      };
      await Promise.race([
        submit(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'deadline-exceeded' })), 15000);
        }),
      ]);
    } catch (error) {
      console.error('Question report submission failed', error);
      const code = String(error?.code || '').toLowerCase();
      const message = String(error?.message || '').toLowerCase();
      if (USE_EMAIL_REPORTS && error?.name === 'AbortError') throw new Error('EmailJS quá thời gian chờ. Chưa xác nhận email đã được gửi; kiểm tra mạng rồi thử lại sau.');
      if (USE_EMAIL_REPORTS && code.includes('emailjs-rejected')) throw new Error('EmailJS từ chối gửi. Kiểm tra Service ID, Template ID, Public Key, địa chỉ nhận trong template và giới hạn tài khoản EmailJS.');
      if (USE_EMAIL_REPORTS && (message.includes('failed to fetch') || message.includes('networkerror'))) throw new Error('Không kết nối được EmailJS. Kiểm tra mạng và thêm https://longcaotien.github.io vào Allowed Origins của EmailJS.');
      if (code.includes('resource-exhausted') || message.includes('quota exceeded') || message.includes('quota-exceeded')) {
        throw new Error('Dịch vụ nhận báo cáo đã hết hạn mức (resource-exhausted). Báo cáo chưa được xác nhận là đã gửi. Kiểm tra Firebase Console → Realtime Database hoặc Firestore → Usage/Billing; chờ quota miễn phí được làm mới hoặc dùng backend khác. Tránh gửi lặp liên tục.');
      }
      if (message.includes('timeout') || message.includes('timed out') || code.includes('deadline-exceeded')) {
        throw new Error('Database chưa xác nhận báo cáo trong 15 giây. Kiểm tra kết nối và Usage/Billing; nếu Firebase Console báo resource-exhausted thì chờ quota được làm mới. Chưa thể xác nhận báo cáo đã lưu; không gửi lặp liên tục.');
      }
      if (code.includes('permission-denied') || code.includes('permission_denied')) {
        const rulesTarget = USE_REALTIME_REPORTS ? 'database' : 'firestore:rules';
        const rulesFile = USE_REALTIME_REPORTS ? 'database.rules.json' : 'firestore.rules';
        throw new Error(`Firebase từ chối quyền ghi (${code}). Kiểm tra Rules trong ${rulesFile}; triển khai bằng: npx firebase-tools deploy --only ${rulesTarget} --project <PROJECT_ID>. Báo cáo lần này chưa được gửi.`);
      }
      if (code.includes('unauthenticated')) throw new Error('Phiên kết nối Firebase đã hết hạn. Tải lại trang rồi gửi lại báo cáo.');
      if (code.includes('unavailable') || code.includes('network')) throw new Error('Không kết nối được dịch vụ database. Kiểm tra mạng rồi thử lại.');
      if (code.includes('invalid-argument')) throw new Error('Dữ liệu báo cáo không hợp lệ. Tải lại trang để nhận phiên bản mới rồi thử lại.');
      throw new Error(`Không gửi được báo cáo${code ? ` (${code})` : ''}. Kiểm tra Firebase Database Rules và kết nối.`);
    } finally {
      clearTimeout(timer);
    }
    setToast('Đã gửi báo cáo câu hỏi cho quản trị viên.');
  }
  async function saveAccessPolicy(nextPolicy) {
    if (!db || !firestoreApi || !firestoreAdmin) throw new Error('Cần đăng nhập bằng tài khoản quản trị đã xác minh và kết nối Firestore.');
    const mode = nextPolicy.mode === 'allowlist' ? 'allowlist' : 'all';
    const cleanList = (items) => [...new Map((Array.isArray(items) ? items : []).map((email) => String(email).trim()).filter((email) => email.length <= 254 && validEmailAddress(email)).map((email) => [email.toLowerCase(), email])).values()].slice(0, 500);
    const blockedEmails = cleanList(nextPolicy.blockedEmails).filter((email) => email.toLowerCase() !== ADMIN_EMAIL);
    const allowedEmails = cleanList(nextPolicy.allowedEmails);
    const desired = new Map();
    allowedEmails.forEach((email) => desired.set(email.toLowerCase(), { email, decision: 'allow' }));
    blockedEmails.forEach((email) => desired.set(email.toLowerCase(), { email, decision: 'block' }));
    const { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc, writeBatch } = firestoreApi;
    const entriesCollection = collection(db, 'accessEntries');
    const currentSnapshot = await getDocs(entriesCollection);
    const current = new Map(currentSnapshot.docs.map((entry) => [String(entry.data().email || '').toLowerCase(), entry]));
    const operations = [];
    for (const [emailKey, entry] of current) {
      const desiredEntry = desired.get(emailKey);
      if (!desiredEntry) operations.push({ type: 'delete', ref: entry.ref });
      else if (entry.data().decision !== desiredEntry.decision || entry.data().email !== desiredEntry.email) {
        operations.push({ type: 'set', ref: entry.ref, data: { ...desiredEntry, updatedAt: serverTimestamp() } });
      }
      desired.delete(emailKey);
    }
    for (const desiredEntry of desired.values()) {
      operations.push({ type: 'set', ref: doc(db, 'accessEntries', encodeURIComponent(desiredEntry.email.toLowerCase())), data: { ...desiredEntry, updatedAt: serverTimestamp() } });
    }
    for (let start = 0; start < operations.length; start += 450) {
      const batch = writeBatch(db);
      operations.slice(start, start + 450).forEach((operation) => {
        if (operation.type === 'delete') batch.delete(operation.ref);
        else batch.set(operation.ref, operation.data);
      });
      await batch.commit();
    }
    const normalized = { mode };
    await setDoc(doc(db, 'siteConfig', 'accessMode'), { ...normalized, updatedAt: serverTimestamp() });
    await deleteDoc(doc(db, 'siteConfig', 'access'));
    setAccessPolicy(normalized);
    setToast('Đã lưu chính sách truy cập.');
  }
  async function setUserAccessDecision(email, decision = 'block') {
    const target = String(email || '').trim();
    const targetKey = target.toLowerCase();
    if (!target) throw new Error('Email không hợp lệ.');
    if (decision === 'block' && targetKey === ADMIN_EMAIL) throw new Error('Không thể chặn tài khoản quản trị viên.');
    const allowedEmails = accessEntries
      .filter((entry) => entry.decision === 'allow' && String(entry.email || '').toLowerCase() !== targetKey)
      .map((entry) => entry.email);
    const blockedEmails = accessEntries
      .filter((entry) => entry.decision === 'block' && String(entry.email || '').toLowerCase() !== targetKey)
      .map((entry) => entry.email);
    if (decision === 'allow') allowedEmails.push(target);
    if (decision === 'block') blockedEmails.push(target);
    await saveAccessPolicy({ mode: accessPolicy.mode, allowedEmails, blockedEmails });
    setToast(
      decision === 'block'
        ? `Đã chặn email ${target}.`
        : decision === 'allow'
          ? `Đã thêm ${target} vào danh sách cho phép.`
          : `Đã gỡ trạng thái đặc biệt của ${target}.`,
    );
  }
  async function deleteUserHistory(entryId) {
    if (!db || !firestoreApi || !firestoreAdmin) throw new Error('Cần quyền quản trị viên đã xác minh.');
    if (!entryId) return;
    const { deleteDoc, doc } = firestoreApi;
    try {
      await withTimeout(deleteDoc(doc(db, 'activeSessions', entryId)), 20_000);
    } catch (error) {
      if (String(error?.code || '').includes('deadline-exceeded')) {
        setToast('Đã xóa trên thiết bị nhưng máy chủ chưa xác nhận (mạng chậm).');
        return;
      }
      throw new Error(describeQuestionWriteError(error));
    }
    setToast('Đã xóa email khỏi lịch sử hoạt động.');
  }
  async function resolveQuestionReport(report, status = 'reviewed', reviewNote = '') {
    if (!firestoreAdmin) throw new Error('Bạn chưa có quyền xử lý báo cáo.');
    const payload = { status, reviewNote: String(reviewNote).slice(0, 1000) };
    try {
      if (USE_REALTIME_REPORTS && realtimeDb && realtimeApi) {
        const { ref, serverTimestamp, update } = realtimeApi;
        await withTimeout(
          update(ref(realtimeDb, `questionReports/${report.id}`), { ...payload, reviewedAt: serverTimestamp() }),
          20_000,
        );
        setToast('Đã cập nhật trạng thái báo cáo.');
        return;
      }
      if (!db || !firestoreApi) throw new Error('Chưa kết nối database nhận báo cáo.');
      const { doc, serverTimestamp, updateDoc } = firestoreApi;
      await withTimeout(
        updateDoc(doc(db, 'questionReports', report.id), { ...payload, reviewedAt: serverTimestamp() }),
        20_000,
      );
      setToast('Đã cập nhật trạng thái báo cáo.');
    } catch (error) {
      if (String(error?.code || '').includes('deadline-exceeded')) {
        setToast('Đã ghi trên thiết bị nhưng máy chủ chưa xác nhận (mạng chậm). Kiểm tra lại sau ít giây.');
        return;
      }
      throw new Error(describeQuestionWriteError(error));
    }
  }
  /**
   * Ghi ngay nội dung môn/bài lên Firestore và chờ máy chủ xác nhận.
   * Dùng cho các thao tác xoá/khôi phục để người dùng nhận phản hồi thật thay vì
   * "bấm xong không biết có lưu được hay không".
   */
  async function pushContent(nextSubjects, nextLessons, successMessage) {
    if (!db || !firestoreApi || !firestoreAdmin) return false;
    const { doc, serverTimestamp, setDoc } = firestoreApi;
    const signature = contentSignature(nextSubjects, nextLessons);
    setSyncStatus('saving');
    try {
      await withTimeout(
        setDoc(doc(db, 'siteConfig', 'content'), { subjects: nextSubjects, lessons: nextLessons, updatedAt: serverTimestamp() }),
        20_000,
      );
      remoteSignature.current = signature;
      setSyncStatus('synced');
      if (successMessage) setToast(successMessage);
      return true;
    } catch (error) {
      console.error('Firestore content save failed', error);
      setSyncStatus('error');
      const code = String(error?.code || '');
      const offline = code.includes('deadline-exceeded') || code.includes('unavailable') || code.includes('network');
      setToast(offline
        ? 'Đã lưu trên thiết bị này nhưng máy chủ chưa xác nhận (mạng chậm). Thay đổi sẽ được gửi lại khi có mạng.'
        : 'Chưa ghi được lên máy chủ. Kiểm tra quyền quản trị và Firestore Rules rồi thử lại.');
      return false;
    }
  }

  async function archiveQuestion(question) {
    return saveQuestion({ ...question, deleted: true }, undefined, 'Đã tạm đóng câu hỏi; học sinh sẽ không thấy cho tới khi bạn bật lại.');
  }
  async function restoreQuestion(question) {
    return saveQuestion({ ...question, deleted: false }, undefined, 'Đã bật lại câu hỏi lên website.');
  }
  async function removeSubject(subject) {
    const confirmed = await confirm({
      title: `Xóa môn “${subject.title}”?`,
      message: 'Môn học sẽ bị gỡ khỏi bảng điều khiển và khỏi danh sách công khai. Bạn vẫn có thể thêm lại sau.',
      confirmLabel: 'Xóa môn học',
      tone: 'danger',
    });
    if (!confirmed) return;
    markTombstone('subjects', subject.id);
    const nextSubjects = subjects.map((item) => (item.id === subject.id ? { ...item, open: false, removed: true } : item));
    setSubjects(nextSubjects);
    await pushContent(nextSubjects, lessons, 'Đã xóa môn học khỏi danh sách.');
  }
  async function removeLesson(lesson) {
    const confirmed = await confirm({
      title: `Xóa “${lesson.title}”?`,
      message: 'Bài học và toàn bộ câu hỏi đi kèm sẽ bị gỡ khỏi lịch học.',
      confirmLabel: 'Xóa bài',
      tone: 'danger',
    });
    if (!confirmed) return;
    markTombstone('lessons', lesson.id);
    const nextLessons = lessons.map((item) => (item.id === lesson.id ? { ...item, open: false, removed: true } : item));
    setLessons(nextLessons);
    await pushContent(subjects, nextLessons, 'Đã xóa bài.');
  }

  async function restoreSubject(subject) {
    clearTombstone('subjects', subject.id);
    const nextSubjects = subjects.map((item) => (item.id === subject.id ? { ...item, removed: false, open: true } : item));
    setSubjects(nextSubjects);
    await pushContent(nextSubjects, lessons, 'Đã khôi phục môn học.');
  }

  async function restoreLesson(lesson) {
    clearTombstone('lessons', lesson.id);
    const nextLessons = lessons.map((item) => (item.id === lesson.id ? { ...item, removed: false, open: true } : item));
    setLessons(nextLessons);
    await pushContent(subjects, nextLessons, 'Đã khôi phục bài học.');
  }
  function startLesson(lesson) {
    const subject = subjects.find((item) => item.id === lesson.subjectId);
    if (!subject) { setToast('Không tìm thấy môn học của bài này'); return; }
    if (!lesson.open || !subject.open) { setToast('Bài học hoặc môn này đang tạm khóa.'); return; }
    const bankSubject = ({ bio: 'biology', chem: 'chemistry' })[subject.id] || subject.id;
    const lessonQuestions = (lesson.questions || []).filter((question) => question.prompt && question.answer).map((question, index) => ({
      id: question.id || `${lesson.id}-q${index + 1}`,
      subject: bankSubject,
      type: 'short',
      topic: lesson.title,
      number: index + 1,
      prompt: question.prompt,
      sampleAnswer: question.answer,
      explanation: question.explanation || '',
      figure: question.imageUrl ? { kind: 'image', url: question.imageUrl } : undefined,
      rawHtml: false,
    }));
    openPractice(subject.id, 'all', lessonQuestions, subject.id);
  }
  async function resetProgress() {
    const confirmed = await confirm({
      title: 'Đặt lại tiến độ?',
      message: 'Toàn bộ số câu đã luyện trên thiết bị này sẽ về 0. Nội dung câu hỏi không thay đổi.',
      confirmLabel: 'Đặt lại',
      tone: 'danger',
    });
    if (!confirmed) return;
    setProgress({});
    setToast('Đã đặt lại tiến độ');
  }

  const currentPageTitle = ({ home: 'Tổng quan', practice: 'Luyện tập', subjects: 'Môn học', schedule: 'Lịch kiểm tra', stats: 'Tiến độ học tập', admin: 'Quản trị' })[page];
  if (!accessPolicyReady || !accessCheckReady) return <AccessStatusPage message="Đang kiểm tra quyền truy cập…" />;
  if (accessDenied) return <><AccessDeniedPage email={signedInEmail} blocked={isEmailBlocked} inAppBrowser={inAppBrowser} showBrowserGuide={showBrowserGuide} onToast={setToast} onLogin={() => { setAuthError(''); setModal('login'); }} onLogout={logout} />{modal === 'login' && <LoginModal onClose={() => { setModal(''); setShowBrowserGuide(false); }} onGoogle={googleLogin} onPreview={previewLogin} preview={import.meta.env.DEV} error={authError} inAppBrowser={inAppBrowser} showBrowserGuide={showBrowserGuide} onToast={setToast} />}</>;
  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <button className="brand" onClick={() => goTo('home')} aria-label="Về trang chủ">
        <span className="brand-mark"><BookOpen size={20} strokeWidth={2.2} /></span>
        <span className="brand-name">góc<span>ôn tập</span><small>STUDY CLUB · 11</small></span>
        <span className="brand-star">✳</span>
      </button>
      <div className="sidebar-label">KHÔNG GIAN HỌC</div>
      <nav className="main-nav">
        <NavButton icon={<LayoutDashboard />} label="Tổng quan" selected={page === 'home'} onClick={() => goTo('home')} />
        <NavButton icon={<Target />} label="Luyện tập" selected={page === 'practice'} onClick={openPracticeHub} onPointerEnter={prefetchPracticePage} onFocus={prefetchPracticePage} count={totalQuestions} />
        <NavButton icon={<BookOpen />} label="Môn học" selected={page === 'subjects'} onClick={() => goTo('subjects')} count={visibleSubjects.length} />
        <NavButton icon={<CalendarDays />} label="Lịch kiểm tra" selected={page === 'schedule'} onClick={() => goTo('schedule')} />
        <NavButton icon={<Activity />} label="Tiến độ học" selected={page === 'stats'} onClick={() => goTo('stats')} />
      </nav>
      <div className="sidebar-label sidebar-subject-label">MÔN CỦA BẠN <button onClick={() => goTo('subjects')} aria-label="Xem môn học"><Plus size={14} /></button></div>
      <div className="side-subject-list">{visibleSubjects.map((subject) => <button className="side-subject" key={subject.id} onClick={() => { setFilter('Tất cả'); setQuery(''); goTo('subjects'); }}>
        <span className={`subject-dot ${subject.color}`}><IconFor name={subject.icon} size={15} /></span><span>{subject.title}</span><i className={subject.open ? 'is-open' : ''} />
      </button>)}</div>
      <div className="sidebar-spacer" />
      <div className="study-note"><div className="note-doodle">✳</div><strong>Học một chút,<br />giỏi hơn mỗi ngày.</strong><span>Nhịp học của bạn, do bạn chọn.</span><div className="note-dots">•••</div></div>
      <div className="sidebar-user">
        {user ? <><Avatar user={user} className="user-avatar" /><div className="user-lines"><strong>{user.displayName || user.email?.split('@')[0]}</strong><span>{admin ? 'Quản trị viên' : 'Thành viên'}</span></div><button className="tiny-icon" onClick={logout} title="Đăng xuất"><LogOut size={15} /></button></> : <><div className="user-avatar guest-avatar"><GraduationCap size={17} /></div><div className="user-lines"><strong>Khách ghé thăm</strong><span>Tiến độ lưu trên máy</span></div><button className="tiny-icon" onClick={() => { setAuthError(''); setModal('login'); }} title="Đăng nhập"><ChevronRight size={17} /></button></>}
      </div>
      <button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Đóng menu"><X /></button>
    </aside>
    {mobileNav && <button className="mobile-backdrop" aria-label="Đóng menu" onClick={() => setMobileNav(false)} />}
    <main className="main-area">
      <header className="topbar">
        <div className="top-left"><button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Mở menu"><Menu /></button><span className="crumb">Không gian học</span><ChevronRight size={14} /><strong>{currentPageTitle}</strong></div>
        <div className="top-actions">
          <label className="search-box"><Search size={16} /><input value={query} onChange={(event) => { setQuery(event.target.value); if (event.target.value) goTo('subjects'); }} placeholder="Tìm bài học..." /><kbd>⌘ K</kbd></label>
          <span className="top-divider" />
          <button className="notification-button" title="Thông báo" onClick={() => setToast('Chưa có thông báo mới.')}><Bell size={18} /><i /></button>
          {user ? <Avatar as="button" user={user} className="top-avatar" onClick={logout} title="Đăng xuất" aria-label="Đăng xuất" /> : <button className="top-login" onClick={() => { setAuthError(''); setModal('login'); }}>Đăng nhập <ArrowRight size={15} /></button>}
        </div>
      </header>
      <div className="page-content" ref={pageContentRef}>
        {!user && inAppBrowser.isInApp && !inAppBannerDismissed && (
          <InAppBrowserNotice
            browser={inAppBrowser}
            variant="banner"
            onToast={setToast}
            onDismiss={() => setInAppBannerDismissed(true)}
          />
        )}
        {/* Không bọc AnimatePresence: chế độ "wait" gỡ trang cũ trước khi gắn trang mới,
            khiến chiều cao tài liệu về 0 trong ~80ms → trình duyệt kéo vị trí cuộn lên đầu
            và người dùng thấy trang "nhảy". Chỉ animate lúc vào trang là đủ. */}
        <motion.div className="page-motion" key={page} variants={pageTransition} initial="initial" animate="animate">
        {page === 'home' && <Dashboard subjects={openSubjects} lessons={activeLessons} progress={progress} overall={overall} completed={completed} onPage={goTo} onStart={startLesson} onOpenSubject={(subject) => openPractice(subject.id)} onSetFilter={setFilter} onQuery={setQuery} />}
        {page === 'practice' && <Suspense fallback={<div className="practice-loading practice-loading--slim"><Sparkles size={18}/><span>Đang mở kho câu hỏi…</span></div>}><PracticePage reportReady={USE_EMAIL_REPORTS || (USE_REALTIME_REPORTS ? Boolean(realtimeDb && realtimeApi) : Boolean(db && firestoreApi))} reportViaEmail={USE_EMAIL_REPORTS} reporterEmail={user?.email || ''} updateVersion={updateVersion} onApplyUpdate={applyReleaseUpdate} initialSubject={practiceSubject} initialType={practiceType} allowedSubjects={allowedPracticeSubjects} questionOverrides={questionOverrides} lessonQuestions={practiceLessonQuestions} onReportQuestion={reportQuestion} onSubjectChange={(value) => { setPracticeSubject(value); setPracticeLessonQuestions([]); }} onExit={() => goTo('home')} /></Suspense>}
        {page === 'subjects' && <SubjectsPage subjects={filteredSubjects} query={query} onStart={(subject) => openPractice(subject.id)} admin={admin} onAdd={() => { setEditing(null); setModal('subject'); }} />}
        {page === 'schedule' && <SchedulePage lessons={activeLessons} subjects={openSubjects} onStart={startLesson} onAdd={() => { setEditing(null); setModal('lesson'); }} admin={admin} />}
        {page === 'stats' && <StatsPage subjects={openSubjects} progress={progress} completed={completed} overall={overall} onReset={resetProgress} />}
        {page === 'admin' && (admin ? <AdminPage subjects={visibleSubjects} lessons={visibleLessons} removedSubjects={removedSubjects} removedLessons={removedLessons} onRestoreSubject={restoreSubject} onRestoreLesson={restoreLesson} syncStatus={syncStatus} questionOverrides={questionOverrides} questionReports={questionReports} activeUsers={activeUsers} activeUsersError={activeUsersError} onSetUserAccess={setUserAccessDecision} onDeleteUserHistory={deleteUserHistory} accessPolicy={accessPolicy} accessEntries={accessEntries} accessPolicyReady={accessPolicyReady} accessPolicyError={accessPolicyError} onSaveAccessPolicy={saveAccessPolicy} cloudError={cloudContentError} onSaveQuestion={saveQuestion} onArchiveQuestion={archiveQuestion} onRestoreQuestion={restoreQuestion} onResolveReport={resolveQuestionReport} onEditSubject={(item) => { setEditing(item); setModal('subject'); }} onEditLesson={(item) => { setEditing(item); setModal('lesson'); }} onRemoveSubject={removeSubject} onRemoveLesson={removeLesson} onToggleSubject={(item) => setSubjects((current) => current.map((subject) => subject.id === item.id ? { ...subject, open: !subject.open } : subject))} onToggleLesson={(item) => setLessons((current) => current.map((lesson) => lesson.id === item.id ? { ...lesson, open: !lesson.open } : lesson))} onAddSubject={() => { setEditing(null); setModal('subject'); }} onAddLesson={() => { setEditing(null); setModal('lesson'); }} /> : <AdminLockPage onHome={() => goTo('home')} onLogin={() => { setAuthError(''); setModal('login'); }} />)}
        </motion.div>
      </div>
      <footer className="page-footer"><span>© 2026 Góc Ôn Tập</span><span>Học vui nhé <span className="footer-heart">♥</span></span><button onClick={() => setToast(openSubjects.length ? `Đang mở ${totalQuestions} câu từ ${openSubjects.length} môn: ${openSubjects.map((subject) => `${subject.title} (${subject.lessons} câu)`).join(' · ')}.` : 'Hiện chưa có môn học nào đang mở. Vào Quản trị để bật lại môn học.')}><CircleHelp size={14} /> Trợ giúp</button></footer>
    </main>
    {modal === 'login' && <LoginModal onClose={() => { setModal(''); setShowBrowserGuide(false); }} onGoogle={googleLogin} onPreview={previewLogin} preview={import.meta.env.DEV} error={authError} inAppBrowser={inAppBrowser} showBrowserGuide={showBrowserGuide} onToast={setToast} />}
    {modal === 'subject' && <SubjectModal subject={editing} onClose={() => { setModal(''); setEditing(null); }} onSave={saveSubject} />}
    {modal === 'lesson' && <LessonModal lesson={editing} subjects={visibleSubjects} onClose={() => { setModal(''); setEditing(null); }} onSave={saveLesson} />}
    <AnimatePresence>{toast && <motion.div className="toast" key="toast" role="status" variants={toastMotion} initial="initial" animate="animate" exit="exit"><span><Check size={16} /></span>{toast}</motion.div>}</AnimatePresence>
  </div>;
}

function NavButton({ icon, label, selected, onClick, count, ...rest }) {
  return <button className={`nav-item ${selected ? 'selected' : ''}`} onClick={onClick} {...rest}>{selected && <motion.i layoutId="nav-pill" className="nav-pill" transition={navPillSpring} />}{icon}<span>{label}</span>{count !== undefined && <small>{count}</small>}</button>;
}

function Dashboard({ subjects, lessons, progress, overall, completed, onPage, onStart, onOpenSubject, onSetFilter, onQuery }) {
  const hour = new Date().getHours();
  const greeting = hour < 11 ? 'Chào buổi sáng' : hour < 17 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const day = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const scope = useRef(null);
  const heroButton = useRef(null);
  useDashboardMotion(scope);
  useMagnet(heroButton);
  return <div className="dashboard-scope" ref={scope}>
    <div className="welcome-line"><span className="eyebrow"><span className="live-dot" /> {greeting} · {day}</span><button className="quick-link" onClick={() => onPage('schedule')}>Xem lịch học <ArrowRight size={14} /></button></div>
    <section className="hero-card">
      
      <div className="hero-copy"><span className="hero-kicker"><Sparkles size={14} /> CHẬM MÀ CHẮC</span><h1>Mỗi ngày một chút,<br /><em>giỏi hơn một chút.</em></h1><p>Gom tất cả góc ôn tập của bạn vào một nơi.<br className="desktop-only" /> Chọn môn học và bắt đầu theo nhịp riêng.</p><button className="hero-button" ref={heroButton} onClick={() => { onSetFilter('Đang mở'); onQuery(''); onPage('subjects'); }}>Khám phá môn học <ArrowRight size={16} /></button><div className="hero-footnote"><span className="avatar-stack"><i>✿</i><i>✎</i><i>☼</i></span><span>Không áp lực. Cứ tiến lên.</span></div></div>
      <div className="hero-art" aria-hidden="true"><div className="art-sun" /><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-book"><div className="book-page page-left"><i /><i /><i /></div><div className="book-page page-right"><i /><i /><i /></div><div className="book-spine" /></div><div className="art-leaf leaf-one">✳</div><div className="art-leaf leaf-two">✦</div><div className="art-label">TRANG MỚI<br /><b>CHỜ BẠN</b></div><div className="art-scribble">✧</div><div className="art-spark">✳</div></div>
      <div className="hero-paper-note"><span>HÔM NAY</span><b>là ngày tốt<br />để bắt đầu.</b><div>✦</div></div>
    </section>
    <section className="stat-strip">
      <div className="stat-cell"><span className="stat-icon stat-purple"><BookOpen size={17} /></span><div><small>MÔN HỌC</small><strong><CountUp value={subjects.length} /><i> môn</i></strong></div></div>
      <span className="stat-separator" />
      <div className="stat-cell"><span className="stat-icon stat-orange"><Target size={17} /></span><div><small>CÂU HỎI CÓ SẴN</small><strong><CountUp value={subjects.reduce((total, subject) => total + Number(subject.lessons || 0), 0)} /><i> câu</i></strong></div></div>
      <span className="stat-separator" />
      <div className="stat-cell"><span className="stat-icon stat-green"><Activity size={17} /></span><div><small>TIẾN ĐỘ CỦA BẠN</small><strong><CountUp value={overall} /><i>%</i></strong></div></div>
      <span className="stat-separator" />
      <div className="stat-cell stat-small-progress"><div className="mini-progress"><div className="progress-ring" style={{ '--progress': `${overall}%` }}><span>{overall}%</span></div><div><small>ĐÃ LUYỆN</small><strong><CountUp value={completed} /><i> câu</i></strong></div></div><ArrowDownRight size={16} className="stat-trend" /></div>
    </section>
    <section className="section-block open-section">
      <div className="section-heading"><div><span className="eyebrow section-eyebrow">LỐI VÀO NHANH</span><h2>Bài đang mở <span className="tiny-star">✳</span></h2><p>Tiếp tục ôn tập từ những nơi bạn đang học.</p></div><button className="text-link" onClick={() => onPage('subjects')}>Tất cả môn học <ArrowRight size={15} /></button></div>
      <div className="subject-grid">{subjects.map((subject, index) => <SubjectCard key={subject.id} subject={subject} progress={progress[subject.id] || 0} index={index} onClick={() => onOpenSubject(subject)} />)}</div>
    </section>
    <section className="lower-grid">
      <div className="activity-panel panel-card"><div className="panel-heading"><div><span className="eyebrow section-eyebrow">BẮT NHỊP HỌC TẬP</span><h3>Bài học & kiểm tra</h3></div><button className="icon-soft" onClick={() => onPage('schedule')} aria-label="Mở lịch"><ArrowRight size={17} /></button></div>
        {lessons.length ? <div className="lesson-list">{lessons.slice(0, 3).map((lesson) => { const subject = subjects.find((item) => item.id === lesson.subjectId); return <button className="lesson-row" key={lesson.id} onClick={() => onStart(lesson)}><span className={`lesson-type-icon ${subject?.color || 'blue'}`}><IconFor name={subject?.icon || 'flask'} size={17} /></span><span className="lesson-text"><strong>{lesson.title}</strong><small>{lesson.detail}</small></span><span className="lesson-status"><i />{lesson.kind}</span><ArrowRight size={15} className="lesson-arrow" /></button>; })}</div> : <EmptyNotice text="Chưa có bài học hoặc kiểm tra nào được mở." />}
        <button className="schedule-link" onClick={() => onPage('schedule')}><CalendarDays size={15} /> Xem toàn bộ lịch học <ArrowRight size={14} /></button>
      </div>
      <div className="focus-card"><div className="focus-scribble">✳</div><span className="eyebrow">MẸO NHỎ HÔM NAY</span><h3>Học theo phiên<br />ngắn thôi nhé.</h3><p>25 phút tập trung, 5 phút nghỉ. Một nhịp nhỏ cũng tạo nên khác biệt lớn.</p><div className="focus-bottom"><span><Clock3 size={14} /> 25 phút</span><span className="focus-illustration">✎</span></div><div className="focus-stamp">NHẸ NHÀNG<br />MỖI NGÀY</div></div>
    </section>
    <div className="integration-note"><span className="integration-icon"><Link2 size={17} /></span><span><b>Ba môn học, một kho câu hỏi.</b> Câu hỏi, đáp án và lời giải đã được tích hợp trực tiếp trong khu vực Luyện tập.</span><button onClick={() => onPage('subjects')}>Tìm hiểu <ArrowRight size={14} /></button></div>
  </div>;
}

function SubjectCard({ subject, progress = 0, index, onClick }) {
  const card = useRef(null);
  useTilt(card);
  return <article ref={card} className={`subject-card ${subject.color} card-index-${index % 3}`}>
    <div className="card-top"><span className="subject-icon"><IconFor name={subject.icon} size={21} /></span><span className={`open-pill ${subject.open ? '' : 'closed'}`}><i />{subject.open ? 'ĐANG MỞ' : 'TẠM ĐÓNG'}</span></div>
    <span className="card-label">{subject.label}</span><h3>{subject.title}</h3><p className="subject-subtitle">{subject.subtitle}</p><p className="subject-description">{subject.description}</p>
    <div className="card-meta"><span><BookOpen size={14} /> {subject.chapters}</span><span><Target size={14} /> {subject.lessons} câu</span></div>
    <div className="card-progress"><div className="progress-caption"><span>Tiến độ cá nhân</span><b>{subject.lessons ? Math.round(progress / subject.lessons * 100) : 0}%</b></div><div className="progress-track"><i style={{ width: `${subject.lessons ? Math.min(100, progress / subject.lessons * 100) : 0}%` }} /></div></div>
    <button className="card-open" onClick={onClick} disabled={!subject.open}>{subject.open ? <>Vào ôn tập <ArrowRight size={16} /></> : <>Chưa mở <LockKeyhole size={15} /></>}</button>
    <div className="card-decoration">{subject.icon === 'leaf' ? '✳' : subject.icon === 'atom' ? '◉' : '✦'}</div>
  </article>;
}

function SubjectsPage({ subjects, query, onStart, admin, onAdd }) {
  return <><PageIntro tag="THƯ VIỆN HỌC TẬP" title={<>Môn học của bạn<span className="period">.</span></>} body="Chỉ hiển thị các môn học đang được mở. Chọn một chủ đề và đi tiếp từ nơi bạn dừng lại." action={admin && <button className="primary-button" onClick={onAdd}><Plus size={16} /> Thêm môn học</button>} />
    <div className="subject-toolbar"><span className="result-count">{query ? `Kết quả cho “${query}”` : `${subjects.length} môn đang mở`}</span></div>
    {subjects.length ? <div className="subject-grid subjects-page-grid">{subjects.map((subject, index) => <SubjectCard key={subject.id} subject={subject} index={index} onClick={() => onStart(subject)} />)}</div> : <div className="empty-panel"><Search size={25} /><h3>Chưa tìm thấy môn học</h3><p>Thử từ khóa khác hoặc chờ quản trị viên mở thêm môn mới nhé.</p></div>}
  </>;
}

function SchedulePage({ lessons, subjects, onStart, onAdd, admin }) {
  const openLessons = lessons.filter((lesson) => lesson.open && subjects.some((subject) => subject.id === lesson.subjectId && subject.open));
  return <><PageIntro tag="KẾ HOẠCH ÔN TẬP" title={<>Lịch kiểm tra<span className="period">.</span></>} body="Theo dõi những bài luyện tập và bài kiểm tra đang được mở." action={admin && <button className="primary-button" onClick={onAdd}><Plus size={16} /> Tạo bài mới</button>} />
    <div className="schedule-summary"><div><span className="summary-symbol">✳</span><div><small>ĐANG MỞ</small><strong>{openLessons.length} bài</strong></div></div><div className="summary-copy">Bắt đầu bất cứ lúc nào — không cần chờ đến ngày kiểm tra.</div></div>
    <div className="schedule-layout"><div className="schedule-main"><div className="schedule-title"><div><span className="eyebrow section-eyebrow">CÓ THỂ BẮT ĐẦU NGAY</span><h3>Bài đang mở</h3></div><span className="count-chip">{openLessons.length} bài</span></div>
      {openLessons.length ? <div className="schedule-list">{openLessons.map((lesson) => { const subject = subjects.find((item) => item.id === lesson.subjectId); return <div className="schedule-item" key={lesson.id}><div className={`schedule-subject-icon ${subject?.color || 'blue'}`}><IconFor name={subject?.icon || 'flask'} size={20} /></div><div className="schedule-details">{lesson.imageUrl && <img className="lesson-cover-thumb" src={lesson.imageUrl} alt="" loading="lazy" />}<span className="eyebrow">{subject?.title || 'Môn học'} · {lesson.kind}</span><h3>{lesson.title}</h3><p>{lesson.detail}</p>{(lesson.questions || []).length > 0 && <small>{lesson.questions.length} câu hỏi có lời giải</small>}</div><span className="open-pill"><i /> ĐANG MỞ</span><button className="outline-button" onClick={() => onStart(lesson)}>Bắt đầu <ArrowRight size={15} /></button></div>; })}</div> : <EmptyNotice text="Hiện chưa có bài nào đang mở. Quản trị viên có thể thêm bài mới." />}
    </div><aside className="schedule-aside"><span className="aside-sticker">✎</span><span className="eyebrow">GÓC GHI CHÚ</span><h3>Nhịp học<br />của riêng bạn.</h3><p>Hãy chia bài lớn thành những phần nhỏ. Mỗi lần hoàn thành một phần, bạn đã tiến gần hơn đến mục tiêu.</p><div className="aside-rule" /><div className="aside-tip"><span>01</span> Bắt đầu từ chủ đề bạn thấy thú vị.</div><div className="aside-tip"><span>02</span> Làm đều, không cần học dồn.</div></aside></div>
  </>;
}

function StatsPage({ subjects, progress, completed, overall, onReset }) {
  return <><PageIntro tag="NHÌN LẠI HÀNH TRÌNH" title={<>Tiến độ học tập<span className="period">.</span></>} body="Theo dõi số câu bạn đã luyện trên thiết bị này." action={<button className="outline-button" onClick={onReset}>Đặt lại tiến độ</button>} />
    <div className="stats-hero"><div className="stats-circle" style={{ '--progress': `${overall}%` }}><div><strong>{overall}%</strong><span>HOÀN THÀNH</span></div></div><div className="stats-hero-copy"><span className="eyebrow">TỔNG QUAN CỦA BẠN</span><h2>{completed === 0 ? 'Chặng đường mới bắt đầu.' : 'Bạn đang đi đúng hướng.'}</h2><p>{completed === 0 ? 'Mỗi lần bấm “Bắt đầu” từ danh sách bài học & kiểm tra sẽ được ghi nhận tại đây.' : `Bạn đã mở luyện tập ${completed} lần. Cứ duy trì nhịp học nhỏ mỗi ngày nhé.`}</p><span className="stats-local-note"><LockKeyhole size={14} /> Tiến độ chỉ được lưu trên thiết bị hiện tại</span></div><div className="stats-doodle">✦</div></div>
    <div className="stats-title-row"><div><span className="eyebrow section-eyebrow">THEO TỪNG MÔN</span><h3>Hành trình môn học</h3></div><span className="count-chip">{subjects.length} môn</span></div>
    <div className="stats-subject-list">{subjects.map((subject) => { const count = Number(progress[subject.id] || 0); const percent = subject.lessons ? Math.round(count / subject.lessons * 100) : 0; return <div className="stats-subject" key={subject.id}><span className={`stats-subject-icon ${subject.color}`}><IconFor name={subject.icon} size={19} /></span><div className="stats-subject-main"><div><strong>{subject.title}</strong><span>{count} / {subject.lessons} câu đã luyện</span></div><div className="progress-track"><i style={{ width: `${percent}%` }} /></div></div><b className="stats-percent">{percent}%</b></div>; })}</div>
  </>;
}

function AdminPage({
  subjects, lessons, removedSubjects = [], removedLessons = [], syncStatus, questionOverrides, questionReports, activeUsers, activeUsersError, onSetUserAccess, onDeleteUserHistory, accessPolicy, accessEntries, accessPolicyReady, accessPolicyError, cloudError,
  onSaveAccessPolicy, onSaveQuestion, onArchiveQuestion, onRestoreQuestion, onResolveReport,
  onEditSubject, onEditLesson, onRemoveSubject, onRemoveLesson, onRestoreSubject, onRestoreLesson,
  onToggleSubject, onToggleLesson, onAddSubject, onAddLesson,
}) {
  const [tab, setTab] = useState('subjects');
  const adminPanelRef = useRef(null);
  // Trước đây dùng animejs với `y: [10, 0]`. anime.js để lại `transform: translateY(0px)`
  // trên từng khối, và một transform sót lại sẽ biến khối đó thành containing block:
  // modal `.qa-editor-backdrop{position:fixed}` bị đẩy ra ngoài màn hình, backdrop chặn click
  // → các nút "Tạo câu hỏi"/"Sửa đáp án" trông như không phản hồi.
  usePanelEntrance(adminPanelRef, tab);
  const statusLabels = { connecting: 'ĐANG KẾT NỐI', saving: 'ĐANG LƯU…', synced: 'ĐÃ ĐỒNG BỘ', offline: 'ĐANG NGOẠI TUYẾN', error: 'LỖI ĐỒNG BỘ', local: 'CHỈ TRÊN THIẾT BỊ', missing: 'CHƯA CÓ DỮ LIỆU CLOUD' };
  const syncMessage = syncStatus === 'synced'
    ? 'Firestore đang đồng bộ realtime tới mọi thiết bị. Sau khi lưu, học sinh nhận thay đổi mà không cần tải lại.'
    : syncStatus === 'saving' || syncStatus === 'connecting'
      ? 'Đang kết nối/lưu dữ liệu cloud. Vui lòng chờ trạng thái “Đã đồng bộ” trước khi đóng trang.'
      : syncStatus === 'error'
        ? 'Không thể đọc/ghi Firestore. Thay đổi vẫn lưu cục bộ; kiểm tra cấu hình Firebase và Firestore Rules.'
        : syncStatus === 'missing'
          ? 'Chưa có dữ liệu cloud hoặc tài khoản này chưa có quyền quản trị Firestore. Hiện nội dung chỉ nằm trên thiết bị.'
          : 'Đang chạy chế độ localStorage: các tab cùng trình duyệt cập nhật tức thì, nhưng thiết bị/người dùng khác không nhận thay đổi. Cần cấu hình Firestore để bật đồng bộ cloud.';
  const pendingReports = questionReports.filter((report) => report.status === 'open').length;
  const knownUsersCount = useMemo(() => {
    const emails = new Set();
    activeUsers.forEach((entry) => { if (entry?.email) emails.add(String(entry.email).toLowerCase()); });
    accessEntries.forEach((entry) => { if (entry?.email) emails.add(String(entry.email).toLowerCase()); });
    return emails.size;
  }, [activeUsers, accessEntries]);
  return <>
    <PageIntro tag="KHÔNG GIAN QUẢN LÝ" title={<>Bảng quản trị<span className="period">.</span></>} body="Quản lý môn học, bài học, ngân hàng câu hỏi, báo cáo và danh sách người dùng." action={<div className="admin-status-stack"><span className="admin-secure"><ShieldCheck size={15} /> CHỈ QUẢN TRỊ VIÊN</span><span className={`admin-sync-badge ${syncStatus}`}><i />{statusLabels[syncStatus] || statusLabels.local}</span></div>} />
    <div className="admin-callout"><span><Settings2 size={17} /></span><div><b>{syncStatus === 'synced' ? 'Đồng bộ trực tiếp đang hoạt động' : 'Trạng thái đồng bộ'}</b><small>{syncMessage} {cloudError && <strong className="admin-cloud-error">{cloudError}</strong>}</small></div></div>
    <div className="admin-tabs admin-tabs-wrap">
      <button className={tab === 'subjects' ? 'active' : ''} onClick={() => setTab('subjects')}>Môn học <span>{subjects.length}</span></button>
      <button className={tab === 'lessons' ? 'active' : ''} onClick={() => setTab('lessons')}>Bài học <span>{lessons.length}</span></button>
      <button className={tab === 'questions' ? 'active' : ''} onClick={() => setTab('questions')}>Câu hỏi & đáp án</button>
      <button className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')}>Báo cáo lỗi <span>{pendingReports}</span></button>
      <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Người dùng <span>{knownUsersCount}</span></button>
      <button className={tab === 'access' ? 'active' : ''} onClick={() => setTab('access')}>Quyền truy cập</button>
    </div>
    <div className="admin-tab-view" ref={adminPanelRef}>
    {tab === 'subjects' && <>
      <div className="admin-table-head"><div><span className="eyebrow section-eyebrow">DANH SÁCH LIÊN KẾT</span><h3>Các môn học</h3></div><button className="primary-button" onClick={onAddSubject}><Plus size={16} /> Thêm môn học</button></div>
      <div className="admin-list">{subjects.map((subject) => <div className="admin-row" key={subject.id}><span className={`admin-row-icon ${subject.color}`}><IconFor name={subject.icon} size={19} /></span><div className="admin-row-main"><strong>{subject.title}</strong><small>{subject.source || subject.url}</small></div><span className="admin-count">{subject.lessons} câu</span><button className={`switch ${subject.open ? 'on' : ''}`} onClick={() => onToggleSubject(subject)} aria-label="Đổi trạng thái"><i /></button><button className="row-action" onClick={() => onEditSubject(subject)} title="Chỉnh sửa"><Pencil size={15} /></button><button className="row-action danger" onClick={() => onRemoveSubject(subject)} title="Xóa"><Trash2 size={15} /></button></div>)}</div>
      <RemovedItemsPanel title="Môn học đã xóa" items={removedSubjects} onRestore={onRestoreSubject} />
    </>}
    {tab === 'lessons' && <>
      <div className="admin-table-head"><div><span className="eyebrow section-eyebrow">BÀI ĐANG HIỂN THỊ</span><h3>Lịch bài học & kiểm tra</h3></div><button className="primary-button" onClick={onAddLesson}><Plus size={16} /> Tạo bài mới</button></div>
      <div className="admin-list">{lessons.map((lesson) => <div className="admin-row" key={lesson.id}><span className={`admin-row-icon ${subjects.find((item) => item.id === lesson.subjectId)?.color || 'blue'}`}><CalendarDays size={18} /></span><div className="admin-row-main"><strong>{lesson.title}</strong><small>{subjects.find((item) => item.id === lesson.subjectId)?.title || 'Chưa chọn môn'} · {lesson.kind} · {(lesson.questions || []).length} câu</small></div><span className={`status-label ${lesson.open ? 'active' : ''}`}>{lesson.open ? 'ĐANG MỞ' : 'TẠM ĐÓNG'}</span><button className={`switch ${lesson.open ? 'on' : ''}`} onClick={() => onToggleLesson(lesson)} aria-label="Đổi trạng thái"><i /></button><button className="row-action" onClick={() => onEditLesson(lesson)} title="Chỉnh sửa"><Pencil size={15} /></button><button className="row-action danger" onClick={() => onRemoveLesson(lesson)} title="Xóa"><Trash2 size={15} /></button></div>)}</div>
      <RemovedItemsPanel title="Bài học đã xóa" items={removedLessons} onRestore={onRestoreLesson} />
    </>}
    {tab === 'questions' && <Suspense fallback={<div className="practice-loading"><Sparkles size={20} /><span>Đang mở trình quản lý câu hỏi…</span></div>}><QuestionAdminPage overrides={questionOverrides} onSaveQuestion={onSaveQuestion} onArchiveQuestion={onArchiveQuestion} onRestoreQuestion={onRestoreQuestion} cloudError={cloudError} /></Suspense>}
    {tab === 'reports' && <QuestionReportsPanel reports={questionReports} onResolve={onResolveReport} />}
    {tab === 'users' && <ActiveUsersPanel users={activeUsers} entries={accessEntries} loadError={activeUsersError} onSetAccess={onSetUserAccess} onDeleteHistory={onDeleteUserHistory} />}
    {tab === 'access' && <AccessControlPanel policy={accessPolicy} entries={accessEntries} ready={accessPolicyReady} loadError={accessPolicyError} onSave={onSaveAccessPolicy} />}
    </div>
    <div className="admin-bottom-note"><LockKeyhole size={15} /> {syncStatus === 'synced' ? 'Dữ liệu chính đã đồng bộ lên Firestore. Câu hỏi và báo cáo cũng cần Firestore Rules được triển khai.' : 'Thay đổi cục bộ có thể không xuất hiện trên thiết bị khác cho tới khi Firebase/Firestore đã kết nối và báo “Đã đồng bộ”.'}</div>
  </>;
}

/**
 * Danh sách mục đã xóa. Mục bị xóa vẫn được giữ lại (đánh dấu `removed`) để thao tác
 * xóa không bị snapshot cũ ghi đè; ở đây cho phép khôi phục lại.
 */
function RemovedItemsPanel({ title, items = [], onRestore }) {
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  if (!items.length) return null;
  async function restore(item) {
    setBusyId(item.id);
    setError('');
    try { await onRestore(item); }
    catch (restoreError) { setError(restoreError.message || 'Không khôi phục được mục này.'); }
    finally { setBusyId(''); }
  }
  return <div className="admin-removed-panel">
    <div className="admin-removed-head"><div><span className="eyebrow section-eyebrow">THÙNG RÁC</span><h4>{title} ({items.length})</h4><p>Đã ẩn khỏi website. Bấm “Khôi phục” để dùng lại.</p></div></div>
    {error && <p className="admin-cloud-error">{error}</p>}
    <div className="admin-list">{items.map((item) => <div className="admin-row is-removed" key={item.id}>
      <span className="admin-row-icon gray"><Trash2 size={17} /></span>
      <div className="admin-row-main"><strong>{item.title}</strong><small>{item.subtitle || item.detail || item.id}</small></div>
      <button className="outline-button admin-restore-item" disabled={busyId === item.id} onClick={() => restore(item)}><RotateCcw size={14} /> {busyId === item.id ? 'Đang khôi phục…' : 'Khôi phục'}</button>
    </div>)}</div>
  </div>;
}

function sessionTimeMs(entry) {
  const value = entry?.lastSeen;
  if (typeof value?.toMillis === 'function') return value.toMillis();
  if (typeof value?.toDate === 'function') return value.toDate().getTime();
  if (typeof value === 'number') return value;
  return 0;
}
function isSessionRecent(entry, now = Date.now()) {
  const seen = sessionTimeMs(entry);
  return seen > 0 && now - seen <= 130_000 && seen - now < 30_000;
}
function formatLastSeen(entry, now = Date.now()) {
  const seen = sessionTimeMs(entry);
  if (!seen) return 'Chưa có thời gian truy cập';
  const diffSec = Math.max(0, Math.floor((now - seen) / 1000));
  if (diffSec < 15) return 'vừa hoạt động';
  if (diffSec < 60) return `${diffSec} giây trước`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(seen));
}
function ActiveUsersPanel({ users = [], entries = [], loadError, onSetAccess, onDeleteHistory }) {
  const confirm = useConfirm();
  const [now, setNow] = useState(Date.now());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const decisionMap = useMemo(
    () => new Map(entries.map((entry) => [String(entry.email || '').toLowerCase(), entry.decision])),
    [entries],
  );
  const directory = useMemo(() => {
    const map = new Map();
    for (const session of users) {
      const email = String(session?.email || '').trim();
      if (!email) continue;
      const key = email.toLowerCase();
      const prev = map.get(key);
      if (!prev || sessionTimeMs(session) >= sessionTimeMs(prev)) {
        map.set(key, {
          key,
          email,
          sessionId: session.id,
          page: session.page || '',
          lastSeen: session.lastSeen,
          online: isSessionRecent(session, now),
          hasSession: true,
          decision: decisionMap.get(key) || '',
        });
      }
    }
    for (const entry of entries) {
      const email = String(entry?.email || '').trim();
      if (!email) continue;
      const key = email.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          email,
          sessionId: '',
          page: '',
          lastSeen: entry.updatedAt || null,
          online: false,
          hasSession: false,
          decision: entry.decision || '',
        });
      }
    }
    return [...map.values()].sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return sessionTimeMs(b) - sessionTimeMs(a);
    });
  }, [users, entries, decisionMap, now]);

  const onlineCount = directory.filter((item) => item.online).length;
  const blockedCount = directory.filter((item) => item.decision === 'block').length;
  const allowedCount = directory.filter((item) => item.decision === 'allow').length;
  const needle = search.trim().toLowerCase();
  const visible = directory.filter((item) => {
    if (needle && !item.email.toLowerCase().includes(needle)) return false;
    if (statusFilter === 'online') return item.online;
    if (statusFilter === 'past') return item.hasSession && !item.online;
    if (statusFilter === 'blocked') return item.decision === 'block';
    if (statusFilter === 'allowed') return item.decision === 'allow';
    return true;
  });

  async function applyDecision(email, decision) {
    setBusyKey(`${email}:${decision}`); setError('');
    try { await onSetAccess(email, decision); }
    catch (saveError) { setError(saveError.message || 'Không cập nhật được trạng thái email.'); }
    finally { setBusyKey(''); }
  }
  async function removeHistory(item) {
    if (!item.sessionId) return;
    const confirmed = await confirm({
      title: `Xóa email “${item.email}” khỏi lịch sử?`,
      message: 'Chỉ xóa bản ghi truy cập gần nhất. Danh sách chặn/cho phép (nếu có) vẫn được giữ nguyên.',
      confirmLabel: 'Xóa khỏi lịch sử',
      tone: 'danger',
    });
    if (!confirmed) return;
    setBusyKey(`${item.email}:delete`); setError('');
    try { await onDeleteHistory(item.sessionId); }
    catch (removeError) { setError(removeError.message || 'Không xóa được lịch sử email.'); }
    finally { setBusyKey(''); }
  }

  const pageLabels = { home: 'Trang chủ', practice: 'Đang luyện tập', subjects: 'Đang xem môn học', schedule: 'Đang xem lịch học', stats: 'Đang xem tiến độ', admin: 'Đang ở trang quản trị' };
  const filters = [
    { id: 'all', label: 'Tất cả', count: directory.length },
    { id: 'online', label: 'Đang online', count: onlineCount },
    { id: 'past', label: 'Đã rời trang', count: directory.filter((u) => u.hasSession && !u.online).length },
    { id: 'blocked', label: 'Đã chặn', count: blockedCount },
    { id: 'allowed', label: 'Cho phép', count: allowedCount },
  ];

  return <section className="active-users-panel">
    <div className="admin-table-head"><div><span className="eyebrow section-eyebrow">LƯU VĨNH VIỄN TRÊN FIRESTORE</span><h3>{directory.length} email · {onlineCount} đang online</h3></div><span className="active-live-indicator"><i /> CẬP NHẬT TRỰC TIẾP</span></div>
    <p className="active-users-note">Mọi tài khoản Google từng đăng nhập đều được giữ lại sau khi thoát trang để bạn dễ tìm kiếm, chặn, bỏ chặn hoặc cấp quyền bất cứ lúc nào.</p>
    <div className="user-dir-toolbar">
      <label className="user-dir-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo email…" /></label>
      <div className="user-dir-filters">
        {filters.map((item) => (
          <button type="button" key={item.id} className={statusFilter === item.id ? 'active' : ''} onClick={() => setStatusFilter(item.id)}>
            {item.label} <span>{item.count}</span>
          </button>
        ))}
      </div>
    </div>
    {loadError && <div className="admin-cloud-error">{loadError}</div>}{error && <div className="auth-error">{error}</div>}
    {visible.length ? <div className="active-users-list">{visible.map((entry) => {
      const isAdminEmail = entry.key === ADMIN_EMAIL;
      const isBusy = busyKey.startsWith(`${entry.email}:`);
      return <article className={`active-user-row ${entry.online ? 'is-online' : 'is-offline'} ${entry.decision === 'block' ? 'is-blocked' : ''}`} key={entry.key}>
        <div className={`active-user-dot ${entry.online ? 'online' : 'offline'}`} title={entry.online ? 'Đang hoạt động' : 'Ngoại tuyến'} />
        <div className="active-user-info">
          <b>{entry.email}</b>
          <span>
            {entry.hasSession
              ? `${pageLabels[entry.page] || 'Đã từng vào website'} · ${formatLastSeen(entry, now)}`
              : 'Trong danh sách quyền truy cập (chưa ghi nhận phiên đăng nhập)'}
          </span>
        </div>
        <div className="user-row-actions">
          {isAdminEmail ? <span className="active-admin-badge">ADMIN</span> : <>
            {entry.decision === 'block' && <span className="active-blocked-badge">ĐÃ CHẶN</span>}
            {entry.decision === 'allow' && <span className="active-allowed-badge">CHO PHÉP</span>}
            {entry.decision === 'block'
              ? <button type="button" className="row-action user-action-btn allow" disabled={isBusy} onClick={() => applyDecision(entry.email, 'clear')}>{isBusy ? 'Đang lưu…' : 'Bỏ chặn'}</button>
              : <button type="button" className="row-action danger user-action-btn" disabled={isBusy} onClick={() => applyDecision(entry.email, 'block')}>{isBusy ? 'Đang lưu…' : 'Chặn'}</button>}
            {entry.decision === 'allow'
              ? <button type="button" className="row-action user-action-btn" disabled={isBusy} onClick={() => applyDecision(entry.email, 'clear')}>Gỡ phép</button>
              : entry.decision !== 'block' && <button type="button" className="row-action user-action-btn allow" disabled={isBusy} onClick={() => applyDecision(entry.email, 'allow')}>Cho phép</button>}
            {entry.hasSession && <button type="button" className="row-action danger" disabled={isBusy} title="Xóa khỏi lịch sử đã vào" aria-label={`Xóa lịch sử ${entry.email}`} onClick={() => removeHistory(entry)}><Trash2 size={14} /></button>}
          </>}
        </div>
      </article>;
    })}</div> : <div className="empty-panel"><Activity size={25} /><h3>Không có email phù hợp</h3><p>{directory.length ? 'Thử đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.' : 'Danh sách tự động lưu khi người học đăng nhập vào website.'}</p></div>}
  </section>;
}

function AccessControlPanel({ policy, entries = [], ready, loadError, onSave }) {
  const [mode, setMode] = useState(policy.mode);
  const [allowedEmails, setAllowedEmails] = useState(() => entries.filter((entry) => entry.decision === 'allow').map((entry) => entry.email));
  const [blockedEmails, setBlockedEmails] = useState(() => entries.filter((entry) => entry.decision === 'block').map((entry) => entry.email));
  const [emailInput, setEmailInput] = useState('');
  const [listTarget, setListTarget] = useState('blocked');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    setMode(policy.mode);
    setAllowedEmails(entries.filter((entry) => entry.decision === 'allow').map((entry) => entry.email));
    setBlockedEmails(entries.filter((entry) => entry.decision === 'block').map((entry) => entry.email));
  }, [policy, entries]);
  function addEmail(event) {
    event.preventDefault();
    const entries = emailInput.split(/[\s,;]+/).map((email) => email.trim()).filter(Boolean);
    if (!entries.length || entries.some((email) => !validEmailAddress(email) || email.length > 254)) {
      setError('Nhập địa chỉ email hợp lệ (có thể phân cách nhiều email bằng dấu phẩy).');
      return;
    }
    if (listTarget === 'blocked' && entries.some((email) => email.toLowerCase() === ADMIN_EMAIL)) {
      setError('Không thể thêm email quản trị viên vào danh sách chặn.');
      return;
    }
    const current = listTarget === 'allowed' ? allowedEmails : blockedEmails;
    const merged = [...new Map([...current, ...entries].map((email) => [email.toLowerCase(), email])).values()];
    if (merged.length > 500) {
      setError('Mỗi danh sách tối đa 500 email.');
      return;
    }
    (listTarget === 'allowed' ? setAllowedEmails : setBlockedEmails)(merged);
    setEmailInput('');
    setError('');
    setNotice(`${entries.length} email đã được thêm vào danh sách nháp. Nhấn Lưu để áp dụng.`);
  }
  async function save() {
    setSaving(true); setError(''); setNotice('');
    try {
      await onSave({ mode, allowedEmails, blockedEmails });
      setNotice('Đã lưu chính sách truy cập lên Firestore.');
    } catch (saveError) {
      setError(saveError.message || 'Không thể lưu danh sách.');
    } finally { setSaving(false); }
  }
  function removeEmail(target, email) {
    (target === 'allowed' ? setAllowedEmails : setBlockedEmails)((current) => current.filter((entry) => entry !== email));
  }
  return <section className="access-control-panel">
    <div className="admin-table-head"><div><span className="eyebrow section-eyebrow">EMAIL ACCESS</span><h3>Quản lý quyền truy cập</h3></div><button className="primary-button" onClick={save} disabled={saving || !ready || Boolean(loadError)}><Check size={15} />{saving ? 'Đang lưu…' : 'Lưu chính sách'}</button></div>
    <div className="access-warning"><ShieldCheck size={17} /><div><b>Giới hạn trên GitHub Pages</b><p>Danh sách đầy đủ chỉ quản trị viên đọc được; người dùng thường chỉ tra cứu trạng thái email của chính họ qua Firestore Rules. Tuy vậy, chặn giao diện phía client vẫn có thể bị vượt qua và không chặn IP/địa chỉ mạng hoặc bảo vệ tệp tĩnh đã tải xuống.</p></div></div>
    {loadError && <div className="admin-cloud-error">{loadError}</div>}
    <fieldset className="access-mode-fieldset"><legend>Ai được vào trang?</legend>
      <label className={`access-mode-option ${mode === 'all' ? 'selected' : ''}`}><input type="radio" name="access-mode" checked={mode === 'all'} onChange={() => setMode('all')} /><span><b>Cho tất cả mọi người</b><small>Tài khoản có email trong danh sách chặn bị ẩn giao diện. Khách có thể bỏ qua chặn vì website không xác minh IP.</small></span></label>
      <label className={`access-mode-option ${mode === 'allowlist' ? 'selected' : ''}`}><input type="radio" name="access-mode" checked={mode === 'allowlist'} onChange={() => setMode('allowlist')} /><span><b>Chỉ email trong danh sách cho phép</b><small>Người học cần đăng nhập Google bằng đúng email đã thêm. Danh sách chặn luôn được ưu tiên.</small></span></label>
    </fieldset>
    <form className="access-add-form" onSubmit={addEmail}><label htmlFor="access-email-input">Thêm email</label><div><select aria-label="Chọn danh sách" value={listTarget} onChange={(event) => setListTarget(event.target.value)}><option value="blocked">Chặn email</option><option value="allowed">Cho phép email</option></select><input id="access-email-input" type="text" value={emailInput} onChange={(event) => setEmailInput(event.target.value)} placeholder="hocvien@example.com" autoComplete="off" /><button className="outline-button" type="submit"><Plus size={15} /> Thêm</button></div><small>Có thể nhập nhiều email, cách nhau bằng dấu phẩy hoặc dấu cách. Nên nhập đúng email tài khoản Google đang đăng nhập.</small></form>
    {error && <div className="auth-error">{error}</div>}{notice && <div className="access-success">{notice}</div>}
    <div className="access-lists-grid"><EmailAccessList title="Email bị chặn" description="Các tài khoản này sẽ thấy màn hình hạn chế." items={blockedEmails} type="blocked" onRemove={removeEmail} /><EmailAccessList title="Email được cho phép" description={mode === 'allowlist' ? 'Chỉ các email này được vào khi bật chế độ giới hạn.' : 'Chỉ có hiệu lực khi chọn chế độ danh sách cho phép.'} items={allowedEmails} type="allowed" onRemove={removeEmail} /></div>
    <p className="access-admin-note"><LockKeyhole size={14} /> Tài khoản quản trị viên luôn được miễn chặn. Các thay đổi chỉ có hiệu lực sau khi nhấn “Lưu chính sách”.</p>
  </section>;
}

function EmailAccessList({ title, description, items, type, onRemove }) {
  return <div className="access-list-card"><div><h4>{title} <span>{items.length}</span></h4><small>{description}</small></div>{items.length ? <ul>{items.map((email) => <li key={email}><span>{email}</span><button className="row-action danger" title="Xóa email" aria-label={`Xóa ${email}`} onClick={() => onRemove(type, email)}><Trash2 size={14} /></button></li>)}</ul> : <p className="access-empty">Danh sách đang trống.</p>}</div>;
}

function AccessStatusPage({ message }) {
  return <div className="access-gate-page"><div className="access-gate-card"><div className="login-mark"><LockKeyhole size={23} /></div><span className="eyebrow">GÓC ÔN TẬP</span><h1>{message}</h1><p>Vui lòng chờ trong giây lát.</p></div></div>;
}

function InAppBrowserNotice({ browser, forced = false, variant = 'card', onToast, onDismiss }) {
  const [copyState, setCopyState] = useState('idle');
  const timerRef = useRef(null);
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const externalUrl = getExternalBrowserUrl(currentUrl, browser.platform);
  const label = browser.isInApp ? browser.appName : 'trình duyệt nhúng';
  const targetBrowser = browser.platform === 'ios' ? 'Safari hoặc Chrome' : 'Chrome';

  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);

  async function handleCopy() {
    const ok = await copyTextToClipboard(currentUrl);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (ok) {
      setCopyState('copied');
      onToast?.('Đã sao chép đường dẫn. Hãy dán vào Chrome/Safari.');
      timerRef.current = window.setTimeout(() => setCopyState('idle'), 2400);
    } else {
      setCopyState('manual');
    }
  }

  if (variant === 'banner') {
    return (
      <div className="inapp-banner" role="status">
        <span className="inapp-banner-icon" aria-hidden="true"><Smartphone size={15} /></span>
        <div className="inapp-banner-copy">
          <strong>Bạn đang mở bằng {label}.</strong>{' '}
          <span>Mở bằng {targetBrowser} để đăng nhập Google ổn định.</span>
        </div>
        <div className="inapp-banner-actions">
          {externalUrl && (
            <a className="inapp-btn inapp-btn-primary" href={externalUrl} rel="noopener noreferrer">
              <ExternalLink size={13} /> Mở Chrome
            </a>
          )}
          <button type="button" className={`inapp-btn ${externalUrl ? 'inapp-btn-secondary' : 'inapp-btn-primary'}`} onClick={handleCopy}>
            {copyState === 'copied' ? <><Check size={13} /> Đã sao chép</> : <><Copy size={13} /> Sao chép link</>}
          </button>
          {onDismiss && <button type="button" className="inapp-banner-close" onClick={onDismiss} aria-label="Ẩn thông báo"><X size={14} /></button>}
        </div>
        {copyState === 'manual' && (
          <input className="inapp-manual-url" value={currentUrl} readOnly onFocus={(event) => event.target.select()} aria-label="Đường dẫn trang" />
        )}
      </div>
    );
  }

  return (
    <div className="inapp-card" role="alert">
      <div className="inapp-card-head">
        <span className="inapp-card-icon" aria-hidden="true"><Smartphone size={16} /></span>
        <div>
          <strong>{forced && !browser.isInApp ? 'Không thể đăng nhập Google tại đây' : `Đang mở trong trình duyệt ${label}`}</strong>
          <p>Google chặn đăng nhập trong {label}. Hãy mở trang bằng <b>{targetBrowser}</b> để tiếp tục.</p>
        </div>
      </div>
      <div className="inapp-actions">
        {externalUrl && (
          <a className="inapp-btn inapp-btn-primary" href={externalUrl} rel="noopener noreferrer">
            <ExternalLink size={14} /> Mở bằng Chrome
          </a>
        )}
        <button type="button" className={`inapp-btn ${externalUrl ? 'inapp-btn-secondary' : 'inapp-btn-primary'}`} onClick={handleCopy}>
          {copyState === 'copied' ? <><Check size={14} /> Đã sao chép đường dẫn</> : <><Copy size={14} /> Sao chép đường dẫn</>}
        </button>
      </div>
      {copyState === 'manual' && (
        <input className="inapp-manual-url" value={currentUrl} readOnly onFocus={(event) => event.target.select()} aria-label="Đường dẫn trang" />
      )}
      <div className="inapp-steps">
        <span>{browser.steps[0]}</span>{' '}
        <kbd>{browser.steps[1]}</kbd>{' '}
        <span>{browser.steps[2]}</span>
      </div>
    </div>
  );
}

function AccessDeniedPage({ email, blocked, inAppBrowser, showBrowserGuide, onToast, onLogin, onLogout }) {
  const needsExternalBrowser = !email && (inAppBrowser?.isInApp || showBrowserGuide);
  return <div className="access-gate-page"><div className="access-gate-card"><div className="login-mark"><LockKeyhole size={23} /></div><span className="eyebrow">GIỚI HẠN TRUY CẬP</span><h1>{blocked ? 'Tài khoản này đang bị chặn.' : 'Trang chỉ dành cho email được duyệt.'}</h1><p>{email ? `Tài khoản hiện tại: ${email}.` : 'Hãy đăng nhập Google bằng email nằm trong danh sách được phép.'}</p>{needsExternalBrowser && <InAppBrowserNotice browser={inAppBrowser} forced={showBrowserGuide} onToast={onToast} />}{email ? <button className="outline-button" onClick={onLogout}>Đăng xuất / đổi tài khoản</button> : <button className={needsExternalBrowser ? 'outline-button' : 'primary-button'} onClick={onLogin}>{needsExternalBrowser ? 'Vẫn thử đăng nhập Google' : 'Đăng nhập Google'} <ArrowRight size={15} /></button>}</div></div>;
}

function QuestionReportsPanel({ reports, onResolve }) {
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  async function update(report, status, note) {
    setSavingId(report.id); setError('');
    try { await onResolve(report, status, note); }
    catch (saveError) { setError(saveError.message || 'Không thể cập nhật báo cáo.'); }
    finally { setSavingId(''); }
  }
  if (!reports.length) return <div className="empty-panel"><Flag size={25} /><h3>Chưa có báo cáo</h3><p>Báo cáo học sinh gửi sẽ xuất hiện tại đây khi Firestore được bật.</p></div>;
  return <section className="report-review-list"><div className="admin-table-head"><div><span className="eyebrow section-eyebrow">TIẾP NHẬN TỪ NGƯỜI HỌC</span><h3>{reports.filter((report) => report.status === 'open').length} báo cáo cần xem</h3></div></div>{error && <p className="admin-cloud-error">{error}</p>}{reports.map((report) => <ReportReviewCard key={report.id} report={report} saving={savingId === report.id} onUpdate={update} />)}</section>;
}

function formatReportDate(value) {
  const date = value?.toDate?.() || (typeof value === 'number' ? new Date(value) : null);
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString('vi-VN') : 'Vừa gửi';
}

function ReportReviewCard({ report, saving, onUpdate }) {
  const [note, setNote] = useState(report.reviewNote || '');
  return <article className={`report-review-card ${report.status === 'open' ? 'needs-review' : ''}`}>
    <div className="report-review-head"><span className={`status-label ${report.status === 'open' ? '' : 'active'}`}>{report.status === 'open' ? 'CHỜ XEM XÉT' : 'ĐÃ XEM XÉT'}</span><span>{report.subject} · {report.topic}</span><time>{formatReportDate(report.createdAt)}</time></div>
    <h3>{report.reason || 'Báo cáo câu hỏi'}</h3><p className="report-question-copy">{report.prompt}</p>{report.details && <p className="report-details"><b>Ghi chú:</b> {report.details}</p>}{report.reporterEmail && <p className="report-contact"><b>Email người gửi:</b> <a href={`mailto:${encodeURIComponent(report.reporterEmail)}`}>{report.reporterEmail}</a></p>}
    <label className="report-review-note">Ghi chú xử lý<textarea rows="2" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ví dụ: Đã sửa đáp án và giải thích…" /></label>
    <div className="report-review-actions"><button className="outline-button" disabled={saving} onClick={() => onUpdate(report, report.status === 'open' ? 'reviewed' : 'open', note)}>{saving ? 'Đang lưu…' : report.status === 'open' ? 'Đánh dấu đã xem' : 'Mở lại báo cáo'}</button></div>
  </article>;
}

function PageIntro({ tag, title, body, action }) { return <div className="page-intro"><div><span className="eyebrow section-eyebrow">{tag}</span><h1>{title}</h1><p>{body}</p></div>{action && <div className="intro-action">{action}</div>}</div>; }
function AdminLockPage({ onHome, onLogin }) { return <div className="admin-lock-page"><div className="admin-lock-mark"><ShieldCheck size={25} /></div><span className="eyebrow">KHU VỰC RIÊNG</span><h1>Trang quản trị</h1><p>Đăng nhập bằng tài khoản quản trị để tiếp tục. Trang này không xuất hiện trong menu học tập.</p><button className="primary-button" onClick={onLogin}>Đăng nhập quản trị <ArrowRight size={15} /></button><button className="text-link" onClick={onHome}>Quay về trang học <ArrowRight size={14} /></button></div>; }
function EmptyNotice({ text }) { return <div className="empty-notice"><span>✳</span><p>{text}</p></div>; }

function LoginModal({ onClose, onGoogle, onPreview, preview, error, inAppBrowser, showBrowserGuide, onToast }) {
  const needsExternalBrowser = Boolean(inAppBrowser?.isInApp || showBrowserGuide);
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="login-modal modal-card"><button className="modal-close" onClick={onClose} aria-label="Đóng"><X size={19} /></button><div className="login-mark"><BookOpen size={24} /></div><span className="eyebrow">CHÀO MỪNG BẠN TRỞ LẠI</span><h2>Mở trang học<br /><em>theo cách của bạn.</em></h2><p>Đăng nhập bằng Gmail/Google để vào khu vực kiểm tra và ôn tập.</p>{needsExternalBrowser && <InAppBrowserNotice browser={inAppBrowser} forced={showBrowserGuide} onToast={onToast} />}<button className={needsExternalBrowser ? 'google-button google-button-muted' : 'google-button'} onClick={onGoogle}><span className="google-g">G</span> {needsExternalBrowser ? 'Vẫn thử đăng nhập Google' : 'Tiếp tục với Google'} <ArrowRight size={16} /></button>{preview && <><div className="login-separator"><span />hoặc<span /></div><button className="preview-login" onClick={onPreview}>Dùng bản xem trước quản trị <ArrowRight size={15} /></button></>}{error && <div className="auth-error"><CircleHelp size={16} /><span>{error}</span></div>}<div className="login-foot"><LockKeyhole size={13} /> Đăng nhập thật yêu cầu cấu hình Firebase của bạn.</div></div></div>;
}

function SubjectModal({ subject, onClose, onSave }) {
  const [form, setForm] = useState(() => ({ title: subject?.title || '', subtitle: subject?.subtitle || '', description: subject?.description || '', url: subject?.url || '', lessons: subject?.lessons || 0, chapters: subject?.chapters || '', label: subject?.label || 'MÔN HỌC', open: subject?.open ?? true }));
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  function submit(event) { event.preventDefault(); if (!form.url.startsWith('https://')) return; onSave({ ...form, lessons: Number(form.lessons), color: subject?.color || 'blue', icon: subject?.icon || 'flask' }); }
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><form className="form-modal modal-card" onSubmit={submit}><div className="modal-heading"><div><span className="eyebrow">THƯ VIỆN MÔN HỌC</span><h2>{subject ? 'Chỉnh sửa môn học' : 'Thêm môn học'}</h2></div><button type="button" className="modal-close" onClick={onClose} aria-label="Đóng"><X size={19} /></button></div><label>Tên môn học<input required value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="Ví dụ: Sinh học" /></label><label>Tên hiển thị / lớp<input value={form.subtitle} onChange={(e) => update('subtitle', e.target.value)} placeholder="Sinh học 11 · Học kỳ I" /></label><label>Mô tả ngắn<textarea value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Nội dung ôn tập..." rows="2" /></label><label>Liên kết trang ôn tập<input type="url" required value={form.url} onChange={(e) => update('url', e.target.value)} placeholder="https://..." /></label><div className="form-row"><label>Số câu hỏi<input type="number" min="0" value={form.lessons} onChange={(e) => update('lessons', e.target.value)} /></label><label>Số chủ đề<input value={form.chapters} onChange={(e) => update('chapters', e.target.value)} placeholder="5 chuyên đề" /></label></div><label className="form-check"><input type="checkbox" checked={form.open} onChange={(e) => update('open', e.target.checked)} /> Cho phép học sinh truy cập môn này</label><div className="form-actions"><button type="button" className="cancel-button" onClick={onClose}>Hủy</button><button type="submit" className="primary-button">{subject ? 'Lưu thay đổi' : 'Thêm môn học'} <ArrowRight size={15} /></button></div></form></div>;
}

function ImagePreview({ file, src, alt }) {
  const [preview, setPreview] = useState(src || '');
  useEffect(() => {
    if (!file) { setPreview(src || ''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file, src]);
  return preview ? <img className="question-image-preview" src={preview} alt={alt} /> : null;
}

function LessonModal({ lesson, subjects, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    title: lesson?.title || '', subjectId: lesson?.subjectId || subjects[0]?.id || '',
    detail: lesson?.detail || '', kind: lesson?.kind || 'Bài kiểm tra',
    open: lesson?.open ?? true, imageUrl: lesson?.imageUrl || '', imageFile: null,
    questions: (lesson?.questions || []).map((question) => ({ ...question, imageFile: null })),
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateQuestion = (index, key, value) => setForm((current) => ({ ...current, questions: current.questions.map((question, i) => i === index ? { ...question, [key]: value } : question) }));
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError('');
    try { await onSave(form); }
    catch (saveError) { setError(saveError.message || 'Không thể lưu bài học.'); }
    finally { setSaving(false); }
  }
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}><form className="form-modal lesson-editor modal-card" onSubmit={submit}>
    <div className="modal-heading"><div><span className="eyebrow">LỊCH ÔN TẬP</span><h2>{lesson ? 'Chỉnh sửa bài' : 'Tạo bài học / kiểm tra'}</h2></div><button type="button" className="modal-close" onClick={onClose} aria-label="Đóng" disabled={saving}><X size={19} /></button></div>
    <label>Tên bài học<input required value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="Tên bài hoặc bài kiểm tra" /></label>
    <label>Môn học<select value={form.subjectId} onChange={(event) => update('subjectId', event.target.value)}>{subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.title}</option>)}</select></label>
    <label>Mô tả / số câu<input value={form.detail} onChange={(event) => update('detail', event.target.value)} placeholder="Ví dụ: Chương 1 · 20 câu" /></label>
    <label>Loại bài<select value={form.kind} onChange={(event) => update('kind', event.target.value)}><option>Bài học</option><option>Luyện tập</option><option>Bài kiểm tra</option></select></label>
    <fieldset className="question-editor-fieldset"><legend>Ảnh bìa bài học</legend><ImagePreview file={form.imageFile} src={form.imageUrl} alt="Ảnh bìa bài học" /><label className="image-picker"><ImagePlus size={17} /> Chọn ảnh từ thiết bị<input type="file" accept="image/*" onChange={(event) => update('imageFile', event.target.files?.[0] || null)} /></label><small>Ảnh tối đa 5 MB. Bật Firebase Storage để học sinh xem ảnh trên thiết bị khác.</small>{form.imageUrl && <button type="button" className="text-link" onClick={() => { update('imageUrl', ''); update('imageFile', null); }}>Gỡ ảnh bìa</button>}</fieldset>
    <fieldset className="lesson-questions-fieldset"><legend>Câu hỏi và đáp án trong bài ({form.questions.length})</legend><p>Thêm câu hỏi dạng tự luận ngắn. Đáp án tham khảo sẽ hiện cho người học sau khi họ chọn xem đáp án.</p>
      {form.questions.map((question, index) => <article className="lesson-question-editor" key={question.id || index}><div className="lesson-question-editor-head"><b>Câu {index + 1}</b><button type="button" className="row-action danger" onClick={() => update('questions', form.questions.filter((_, i) => i !== index))}><Trash2 size={14} /> Xóa</button></div><label>Nội dung câu hỏi<textarea required rows="3" value={question.prompt || ''} onChange={(event) => updateQuestion(index, 'prompt', event.target.value)} placeholder="Nhập nội dung câu hỏi…" /></label><label>Đáp án tham khảo<textarea required rows="3" value={question.answer || ''} onChange={(event) => updateQuestion(index, 'answer', event.target.value)} placeholder="Nhập đáp án…" /></label><label>Giải thích thêm<textarea rows="2" value={question.explanation || ''} onChange={(event) => updateQuestion(index, 'explanation', event.target.value)} placeholder="Không bắt buộc" /></label><label className="image-picker"><ImagePlus size={16} /> Thêm hình cho câu này<input type="file" accept="image/*" onChange={(event) => updateQuestion(index, 'imageFile', event.target.files?.[0] || null)} /></label><ImagePreview file={question.imageFile} src={question.imageUrl} alt="Ảnh câu hỏi" /></article>)}
      <button type="button" className="outline-button add-lesson-question" onClick={() => update('questions', [...form.questions, { prompt: '', answer: '', explanation: '', imageUrl: '', imageFile: null }])}><Plus size={15} /> Thêm câu hỏi và đáp án</button>
    </fieldset>
    <label className="form-check"><input type="checkbox" checked={form.open} onChange={(event) => update('open', event.target.checked)} /> Mở bài ngay sau khi lưu</label>
    {error && <div className="auth-error">{error}</div>}
    <div className="form-actions"><button type="button" className="cancel-button" onClick={onClose} disabled={saving}>Hủy</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Đang tải ảnh và lưu…' : lesson ? 'Lưu thay đổi' : 'Tạo bài'} <ArrowRight size={15} /></button></div>
  </form></div>;
}

export default App;
