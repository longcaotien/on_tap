import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowRight, Bell, BookOpen, CalendarDays, Check, ChevronRight,
  CircleHelp, GraduationCap, LayoutDashboard, LogOut, Menu, Plus, Search, Sparkles, Target, X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { GoogleAuthProvider, signInWithPopup, signOut } from '@firebase/auth';
import bank from './data/questionBank.json';
import { navPillSpring, pageTransition, toastMotion, usePanelEntrance } from './motion/index.jsx';
import { detectInAppBrowser, isInAppAuthError } from './utils/inAppBrowser.js';
import { scrollPageToTop } from './utils/pageScroll.js';
import { useConfirm } from './ui/confirm.jsx';
import { startAntiCheat } from './security/antiCheat.js';
import {
  ADMIN_EMAIL, EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID,
  LESSONS_KEY, PRACTICE_STATE_KEY, PROGRESS_KEY, SUBJECTS_KEY, USE_EMAIL_REPORTS,
  USE_REALTIME_REPORTS, applyTombstones, buildQuestionOverridePayload, clearTombstone,
  contentSignature, describeQuestionWriteError, hasGoogleLogin, markTombstone,
  normalizeAccessPolicy, normalizeLessons, normalizeLessonsSynced, normalizeProgress,
  normalizeSubjects, normalizeSubjectsSynced, readStore, seedLessons, subjectDefaults,
  toAppSubjectId, toBankSubjectId, validEmailAddress, withTimeout,
} from './config/constants.js';
import { useFirebaseAuth } from './hooks/useFirebaseAuth.js';
import { useSyncedLocalState } from './hooks/useSyncedLocalState.js';
import { Avatar } from './components/ui/Avatar.jsx';
import { SubjectIcon } from './components/ui/SubjectIcon.jsx';
import { InAppBrowserNotice } from './components/ui/InAppBrowserNotice.jsx';
import { Dashboard } from './components/pages/Dashboard.jsx';
import { SubjectsPage } from './components/pages/SubjectsPage.jsx';
import { SchedulePage } from './components/pages/SchedulePage.jsx';
import { StatsPage } from './components/pages/StatsPage.jsx';
import { AccessDeniedPage, AccessStatusPage, AdminLockPage, LoginModal } from './components/pages/AuthGates.jsx';
import { AdminPage } from './components/admin/AdminPage.jsx';
import { LessonModal, SubjectModal } from './components/admin/AdminModals.jsx';

const loadPracticePage = () => import('./Practice.jsx');
const PracticePage = lazy(loadPracticePage);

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

const QUESTION_SUBJECT_BY_ID = new Map(bank.questions.map((q) => [q.id, q.subject]));

function computePracticeMetrics() {
  const saved = readStore(PRACTICE_STATE_KEY, {});
  const answers = saved && typeof saved.answers === 'object' && !Array.isArray(saved.answers) ? saved.answers : {};
  const answeredBySubject = {};
  const correctBySubject = {};
  for (const [id, entry] of Object.entries(answers)) {
    if (!entry?.checked && !entry?.selfRated) continue;
    const bankSubject = QUESTION_SUBJECT_BY_ID.get(id);
    if (!bankSubject) continue;
    const appId = toAppSubjectId(bankSubject);
    answeredBySubject[appId] = (answeredBySubject[appId] || 0) + 1;
    if (entry.correct) correctBySubject[appId] = (correctBySubject[appId] || 0) + 1;
  }
  return { answeredBySubject, correctBySubject };
}

function NavButton({ icon, label, selected, onClick, count, ...rest }) {
  return (
    <button className={`nav-item ${selected ? 'selected' : ''}`} onClick={onClick} {...rest}>
      {selected && <motion.i layoutId="nav-pill" className="nav-pill" transition={navPillSpring} />}
      {icon}
      <span>{label}</span>
      {count !== undefined && <small>{count}</small>}
    </button>
  );
}

function App() {
  const [subjects, setSubjects] = useSyncedLocalState(SUBJECTS_KEY, subjectDefaults, normalizeSubjectsSynced);
  const [lessons, setLessons] = useSyncedLocalState(LESSONS_KEY, seedLessons, normalizeLessonsSynced);
  const [legacyProgress, setLegacyProgress] = useSyncedLocalState(PROGRESS_KEY, {}, normalizeProgress);
  const [practiceMetrics, setPracticeMetrics] = useState(computePracticeMetrics);
  const [page, setPage] = useState(() => (window.location.pathname.endsWith('/admin.html') ? 'admin' : 'home'));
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

  const { auth, db, firestoreApi, storage, storageApi, realtimeDb, realtimeApi, user, setUser, ready: authReady } = useFirebaseAuth();
  const admin = user?.email?.toLowerCase() === ADMIN_EMAIL || user?.email === 'preview@ontap.local';
  const firestoreAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL && user?.emailVerified === true;
  const signedInEmail = String(user?.email || '').trim().toLowerCase();
  const ownAccessEntry = accessEntries.find((entry) => String(entry.email || '').toLowerCase() === signedInEmail);
  const isEmailBlocked = ownAccessEntry?.decision === 'block';
  const isEmailAllowed = ownAccessEntry?.decision === 'allow';
  const accessDenied = !admin && (isEmailBlocked || (accessPolicy.mode === 'allowlist' && (!signedInEmail || !isEmailAllowed)));

  usePanelEntrance(pageContentRef, page, { enabled: accessPolicyReady && accessCheckReady });

  const refreshPracticeMetrics = useCallback(() => {
    const next = computePracticeMetrics();
    setPracticeMetrics((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
  }, []);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === PRACTICE_STATE_KEY) refreshPracticeMetrics();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshPracticeMetrics]);

  // Combine real practice answer counts with legacy start counters (favoring real counts whenever present).
  const progress = useMemo(() => {
    const merged = { ...legacyProgress };
    for (const [id, count] of Object.entries(practiceMetrics.answeredBySubject)) {
      merged[id] = count;
    }
    return merged;
  }, [legacyProgress, practiceMetrics.answeredBySubject]);

  const accuracyMap = useMemo(() => {
    const map = {};
    for (const [id, total] of Object.entries(practiceMetrics.answeredBySubject)) {
      if (total > 0) map[id] = Math.round(((practiceMetrics.correctBySubject[id] || 0) / total) * 100);
    }
    return map;
  }, [practiceMetrics]);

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
      } catch { /* Offline */ }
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
    if (!authReady) return undefined;
    if (!db) {
      remoteListening.current = false;
      setSyncStatus('local');
      setRemoteReady(true);
      return undefined;
    }
    if (!firestoreApi) {
      remoteListening.current = false;
      setSyncStatus('connecting');
      return undefined;
    }
    const { doc, onSnapshot, serverTimestamp, setDoc } = firestoreApi;
    remoteListening.current = false;
    setRemoteReady(false);
    setSyncStatus('connecting');
    const contentRef = doc(db, 'siteConfig', 'content');
    return onSnapshot(contentRef, { includeMetadataChanges: true }, (snapshot) => {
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
        remoteSignature.current = contentSignature(initial.subjects, initial.lessons);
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
        setDoc(contentRef, { subjects: nextSubjects, lessons: nextLessons, updatedAt: serverTimestamp() })
          .catch((error) => console.error('Firestore tombstone re-write failed', error));
      }
      setSubjects((current) => (JSON.stringify(current) === JSON.stringify(nextSubjects) ? current : nextSubjects));
      setLessons((current) => (JSON.stringify(current) === JSON.stringify(nextLessons) ? current : nextLessons));
      setRemoteReady(true);
      setSyncStatus(snapshot.metadata.fromCache ? 'offline' : snapshot.metadata.hasPendingWrites ? 'saving' : 'synced');
    }, (error) => {
      console.error('Firestore live sync failed', error);
      setRemoteReady(true);
      setSyncStatus('error');
    });
  }, [db, firestoreApi, authReady, firestoreAdmin, setSubjects, setLessons]);

  useEffect(() => {
    if (!db || !firestoreApi || !authReady || !firestoreAdmin || !remoteReady || !remoteListening.current) return;
    const { doc, serverTimestamp, setDoc } = firestoreApi;
    const signature = contentSignature(subjects, lessons);
    if (signature === remoteSignature.current) return;
    const sequence = ++writeSequence.current;
    setSyncStatus('saving');
    setDoc(doc(db, 'siteConfig', 'content'), { subjects, lessons, updatedAt: serverTimestamp() })
      .then(() => {
        if (sequence !== writeSequence.current) return;
        remoteSignature.current = signature;
        setSyncStatus('synced');
      })
      .catch((error) => {
        if (sequence !== writeSequence.current) return;
        console.error('Firestore content save failed', error);
        setSyncStatus('error');
        setToast('Đã lưu trên thiết bị, chưa đồng bộ lên máy chủ.');
      });
  }, [db, firestoreApi, authReady, firestoreAdmin, remoteReady, subjects, lessons]);

  useEffect(() => {
    const shouldListen = page === 'admin' ? firestoreAdmin : page === 'practice' && practiceLessonQuestions.length === 0;
    if (!db || !firestoreApi) { setQuestionOverrides([]); return undefined; }
    if (!shouldListen) return undefined;
    const { collection, onSnapshot, query: fsQuery, where } = firestoreApi;
    const overrides = collection(db, 'questionOverrides');
    const source = page === 'admin' ? overrides : fsQuery(overrides, where('subject', '==', practiceSubject));
    return onSnapshot(source, (snapshot) => {
      setQuestionOverrides(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id })));
      setCloudContentError('');
    }, (error) => {
      console.error('Question override listener failed', error);
      setCloudContentError('Không đọc được câu hỏi cloud. Kiểm tra kết nối Firestore và Rules.');
    });
  }, [db, firestoreApi, page, firestoreAdmin, practiceSubject, practiceLessonQuestions.length]);

  useEffect(() => {
    if (!authReady) return undefined;
    if (!db || !firestoreApi) {
      setAccessPolicyReady(true);
      setAccessPolicyError('Firebase Firestore chưa được cấu hình; danh sách truy cập chưa thể đồng bộ.');
      return undefined;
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
        } catch (error) { console.warn('Could not read legacy access mode', error); }
      } else {
        setAccessPolicy({ mode: 'all' });
      }
      if (active) { setAccessPolicyReady(true); setAccessPolicyError(''); }
    }, (error) => {
      console.error('Access policy listener failed', error);
      if (!active) return;
      setAccessPolicyReady(true);
      setAccessPolicyError('Không đọc được chính sách truy cập. Đang mở theo chế độ mặc định.');
    });
    return () => { active = false; unsubscribe(); };
  }, [db, firestoreApi, authReady, firestoreAdmin]);

  useEffect(() => {
    if (!authReady) return undefined;
    if (!db || !firestoreApi) {
      setAccessEntries([]);
      setAccessCheckReady(true);
      return undefined;
    }
    const { collection, doc, getDoc, onSnapshot, query: fsQuery, where } = firestoreApi;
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
        } catch (error) { console.warn('Could not load legacy access lists', error); }
        if (active) setAccessCheckReady(true);
      }, (error) => {
        console.error('Access entries listener failed', error);
        if (!active) return;
        setAccessEntries([]);
        setAccessCheckReady(true);
        setAccessPolicyError('Không đọc được danh sách email; kiểm tra Firestore Rules.');
      });
      return () => { active = false; unsubscribe(); };
    }
    const email = String(user?.email || '').trim();
    if (!email) {
      setAccessEntries([]);
      setAccessCheckReady(true);
      return undefined;
    }
    setAccessCheckReady(false);
    return onSnapshot(fsQuery(entriesRef, where('email', '==', email)), (snapshot) => {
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
      return undefined;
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
    return startAntiCheat({ url, user, sealedKeys: [PROGRESS_KEY], onBanned: () => setToast('Tài khoản đã bị chặn do vi phạm quy định.') });
  }, [user, admin, accessDenied]);

  useEffect(() => {
    if (!firestoreAdmin || !db || !firestoreApi) { setActiveUsers([]); setActiveUsersError(''); return undefined; }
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
    if (!firestoreAdmin || (USE_REALTIME_REPORTS && (!realtimeDb || !realtimeApi))) { setQuestionReports([]); return undefined; }
    if (USE_REALTIME_REPORTS && realtimeDb && realtimeApi) {
      const { ref, query: rtQuery, orderByChild, limitToLast, onValue } = realtimeApi;
      return onValue(rtQuery(ref(realtimeDb, 'questionReports'), orderByChild('createdAt'), limitToLast(100)), (snapshot) => {
        const values = snapshot.val() || {};
        setQuestionReports(Object.entries(values).map(([id, data]) => ({ ...data, id })).reverse());
      }, (error) => {
        console.error('Realtime Database reports listener failed', error);
        setCloudContentError('Không đọc được báo cáo từ Realtime Database.');
      });
    }
    if (!db || !firestoreApi) { setQuestionReports([]); return undefined; }
    const { collection, limit, onSnapshot, orderBy, query: fsQuery } = firestoreApi;
    return onSnapshot(fsQuery(collection(db, 'questionReports'), orderBy('createdAt', 'desc'), limit(100)), (snapshot) => {
      setQuestionReports(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id })));
    }, (error) => {
      console.error('Question report listener failed', error);
      setCloudContentError('Không đọc được báo cáo. Kiểm tra quyền quản trị trong Firestore Rules.');
    });
  }, [db, firestoreApi, firestoreAdmin, realtimeDb, realtimeApi]);

  useEffect(() => { if (!toast) return undefined; const timer = setTimeout(() => setToast(''), 2800); return () => clearTimeout(timer); }, [toast]);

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

  useEffect(() => {
    if (!practicePrefetchPromise && typeof window !== 'undefined') {
      const idle = window.requestIdleCallback || ((cb) => window.setTimeout(cb, 1600));
      const cancelIdle = window.cancelIdleCallback || window.clearTimeout;
      const id = idle(() => { prefetchPracticePage(); }, { timeout: 3000 });
      return () => cancelIdle(id);
    }
    return undefined;
  }, []);

  const visibleSubjects = useMemo(() => subjects.filter((subject) => !subject.removed), [subjects]);
  const removedSubjects = useMemo(() => subjects.filter((subject) => subject.removed), [subjects]);
  const visibleLessons = useMemo(() => lessons.filter((lesson) => !lesson.removed), [lessons]);
  const removedLessons = useMemo(() => lessons.filter((lesson) => lesson.removed), [lessons]);
  const openSubjects = useMemo(() => subjects.filter((subject) => subject.open && !subject.removed), [subjects]);
  const filteredSubjects = useMemo(() => openSubjects.filter((subject) => (
    `${subject.title} ${subject.subtitle} ${subject.description}`.toLowerCase().includes(query.toLowerCase())
  )), [openSubjects, query]);
  const activeLessons = lessons.filter((lesson) => lesson.open && !lesson.removed && openSubjects.some((subject) => subject.id === lesson.subjectId));

  const allowedPracticeSubjects = useMemo(() => (
    openSubjects
      .filter((subject) => ['bio', 'biology', 'physics', 'physicsExtra', 'chem', 'chemistry', 'informatics'].includes(subject.id))
      .map((subject) => toBankSubjectId(subject.id))
  ), [openSubjects]);

  const totalQuestions = openSubjects.reduce((sum, subject) => sum + Number(subject.lessons || 0), 0);
  const completed = openSubjects.reduce((sum, subject) => sum + Math.min(Number(subject.lessons || 0), Number(progress[subject.id] || 0)), 0);
  const overall = totalQuestions ? Math.min(100, Math.round((completed / totalQuestions) * 100)) : 0;
  const totalPracticedAnswers = Object.values(practiceMetrics.answeredBySubject).reduce((s, n) => s + n, 0);
  const totalCorrect = Object.values(practiceMetrics.correctBySubject).reduce((s, n) => s + n, 0);
  const overallAccuracy = totalPracticedAnswers ? Math.round((totalCorrect / totalPracticedAnswers) * 100) : null;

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
    scrollPageToTop('auto');
  }

  function launchPractice(subjectId, type = 'all', lessonQuestions = []) {
    const bankSubjectId = toBankSubjectId(subjectId);
    const subject = subjects.find((item) => toBankSubjectId(item.id) === bankSubjectId || item.id === bankSubjectId);
    if (!subject || subject.removed || !subject.open || !['biology', 'physics', 'physicsExtra', 'chemistry', 'informatics'].includes(bankSubjectId)) {
      setToast(
        !subject ? 'Môn học này chưa có kho câu hỏi được tích hợp.'
          : subject.removed ? `Môn ${subject.title} đã bị xóa khỏi danh sách.`
            : `Môn ${subject.title} đang tạm khóa.`,
      );
      return false;
    }
    setPracticeSubject(bankSubjectId);
    setPracticeType(type);
    setPracticeLessonQuestions(lessonQuestions);
    goTo('practice');
    return true;
  }

  function openPractice(subjectId = 'biology', type = 'all', lessonQuestions = []) {
    if (!hasGoogleLogin(user)) {
      setPendingPractice({ subjectId, type, lessonQuestions });
      setAuthError('Đăng nhập bằng tài khoản Google/Gmail để vào khu vực kiểm tra và ôn tập.');
      setModal('login');
      return false;
    }
    return launchPractice(subjectId, type, lessonQuestions);
  }

  function openPracticeHub() {
    const current = subjects.find((item) => toBankSubjectId(item.id) === practiceSubject || item.id === practiceSubject);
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
        launchPractice(nextPractice.subjectId, nextPractice.type, nextPractice.lessonQuestions);
      }
    } catch (error) {
      if (isInAppAuthError(error)) {
        setShowBrowserGuide(true);
        setAuthError(`Trình duyệt hiện tại không hỗ trợ đăng nhập Google. Hãy mở trang bằng ${inAppBrowser.platform === 'ios' ? 'Safari hoặc Chrome' : 'Chrome'}.`);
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

  function previewLogin() {
    setUser({ email: 'preview@ontap.local', displayName: 'Admin bản xem trước', photoURL: '' });
    setModal('');
    setAuthError('');
    setToast('Đã vào chế độ quản trị bản xem trước');
  }

  async function logout() {
    if (auth) await signOut(auth);
    setUser(null);
    goTo('home');
    setToast('Đã đăng xuất');
  }

  function saveSubject(form) {
    if (editing) {
      clearTombstone('subjects', editing.id);
      setSubjects((current) => current.map((item) => (item.id === editing.id ? { ...item, ...form, removed: false } : item)));
    } else {
      setSubjects((current) => [...current, { ...form, id: `custom-${Date.now()}`, color: 'blue', icon: 'flask', label: 'MÔN HỌC', open: true, source: 'Do quản trị viên thêm' }]);
    }
    setModal('');
    setEditing(null);
    setToast(editing ? 'Đã lưu thay đổi' : 'Đã thêm môn học');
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
      if (editing) {
        clearTombstone('lessons', editing.id);
        setLessons((current) => current.map((item) => (item.id === editing.id ? { ...item, ...saved, removed: false } : item)));
      } else {
        setLessons((current) => [{ ...saved, id: `lesson-${Date.now()}`, open: true }, ...current]);
      }
      setModal('');
      setEditing(null);
      setToast(editing ? 'Đã cập nhật bài và nội dung' : 'Đã tạo bài cùng nội dung câu hỏi');
    } catch (error) {
      setToast(error.message || 'Không thể lưu bài học');
      throw error;
    }
  }

  async function saveQuestion(question, imageFile, successMessage = 'Đã lưu câu hỏi.') {
    if (!firestoreAdmin) throw new Error('Tài khoản hiện tại chưa có quyền ghi câu hỏi.');
    if (!db || !firestoreApi) throw new Error('Chưa kết nối được Firestore.');
    const id = String(question?.id || '').trim();
    if (!id) throw new Error('Câu hỏi thiếu mã định danh (id).');
    const { doc, serverTimestamp, setDoc } = firestoreApi;
    let figure = question.figure || null;
    if (imageFile) {
      const imageUrl = await uploadStudyImage(imageFile, 'questions');
      figure = { kind: 'image', url: imageUrl };
    } else if (question.imageUrl) {
      figure = { kind: 'image', url: question.imageUrl };
    }
    const payload = { ...buildQuestionOverridePayload(question, figure), updatedAt: serverTimestamp() };
    try {
      await withTimeout(setDoc(doc(db, 'questionOverrides', id), payload), 20_000);
      setToast(successMessage);
    } catch (error) {
      console.error('Question override save failed', error);
      if (String(error?.code || '').includes('deadline-exceeded')) {
        setToast('Đã ghi trên thiết bị nhưng máy chủ chưa xác nhận (mạng chậm).');
        return payload;
      }
      throw new Error(describeQuestionWriteError(error));
    }
    return payload;
  }

  async function reportQuestion(question, reason, details) {
    const email = String(user?.email || '').trim().slice(0, 254);
    if (email && !validEmailAddress(email)) throw new Error('Email không hợp lệ.');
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
    const submit = async () => {
      if (USE_EMAIL_REPORTS) {
        const controller = new AbortController();
        const requestTimer = setTimeout(() => controller.abort(), 12_000);
        let res;
        try {
          res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              service_id: EMAILJS_SERVICE_ID,
              template_id: EMAILJS_TEMPLATE_ID,
              user_id: EMAILJS_PUBLIC_KEY,
              template_params: {
                question_id: report.questionId, subject: report.subject, topic: report.topic,
                prompt: report.prompt, reason: report.reason,
                details: report.details || '(Không có mô tả thêm)',
                email: report.reporterEmail || '',
                reported_at: new Date().toLocaleString('vi-VN'),
                site_url: `${window.location.origin}${window.location.pathname}`,
              },
            }),
          });
        } finally { clearTimeout(requestTimer); }
        if (!res.ok) throw Object.assign(new Error(`Email service returned ${res.status}`), { code: 'emailjs-rejected' });
        if (USE_REALTIME_REPORTS && realtimeDb && realtimeApi) {
          const { ref, push, set, serverTimestamp } = realtimeApi;
          set(push(ref(realtimeDb, 'questionReports')), { ...report, createdAt: serverTimestamp() }).catch(() => {});
        }
        return;
      }
      if (USE_REALTIME_REPORTS && realtimeDb && realtimeApi) {
        const { ref, push, set, serverTimestamp } = realtimeApi;
        await set(push(ref(realtimeDb, 'questionReports')), { ...report, createdAt: serverTimestamp() });
      } else if (!USE_REALTIME_REPORTS && db && firestoreApi) {
        const { addDoc, collection, serverTimestamp } = firestoreApi;
        await addDoc(collection(db, 'questionReports'), { ...report, createdAt: serverTimestamp() });
      } else {
        throw new Error('Chưa kết nối dịch vụ nhận báo cáo.');
      }
    };
    await withTimeout(submit(), 15_000);
    setToast('Đã gửi báo cáo câu hỏi cho quản trị viên.');
  }

  async function saveAccessPolicy(nextPolicy) {
    if (!db || !firestoreApi || !firestoreAdmin) throw new Error('Cần quyền quản trị viên đã xác minh.');
    const mode = nextPolicy.mode === 'allowlist' ? 'allowlist' : 'all';
    const cleanList = (items) => [...new Map((Array.isArray(items) ? items : []).map((email) => String(email).trim()).filter((email) => email.length <= 254 && validEmailAddress(email)).map((email) => [email.toLowerCase(), email])).values()].slice(0, 500);
    const blockedEmails = cleanList(nextPolicy.blockedEmails).filter((email) => email.toLowerCase() !== ADMIN_EMAIL);
    const allowedEmails = cleanList(nextPolicy.allowedEmails);
    const desired = new Map();
    allowedEmails.forEach((email) => desired.set(email.toLowerCase(), { email, decision: 'allow' }));
    blockedEmails.forEach((email) => desired.set(email.toLowerCase(), { email, decision: 'block' }));
    const { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc, writeBatch } = firestoreApi;
    const currentSnapshot = await getDocs(collection(db, 'accessEntries'));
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
      operations.slice(start, start + 450).forEach((op) => { if (op.type === 'delete') batch.delete(op.ref); else batch.set(op.ref, op.data); });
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
    const allowedEmails = accessEntries.filter((entry) => entry.decision === 'allow' && String(entry.email || '').toLowerCase() !== targetKey).map((entry) => entry.email);
    const blockedEmails = accessEntries.filter((entry) => entry.decision === 'block' && String(entry.email || '').toLowerCase() !== targetKey).map((entry) => entry.email);
    if (decision === 'allow') allowedEmails.push(target);
    if (decision === 'block') blockedEmails.push(target);
    await saveAccessPolicy({ mode: accessPolicy.mode, allowedEmails, blockedEmails });
    setToast(decision === 'block' ? `Đã chặn ${target}.` : decision === 'allow' ? `Đã cho phép ${target}.` : `Đã gỡ trạng thái của ${target}.`);
  }

  async function deleteUserHistory(entryId) {
    if (!db || !firestoreApi || !firestoreAdmin || !entryId) return;
    await withTimeout(firestoreApi.deleteDoc(firestoreApi.doc(db, 'activeSessions', entryId)), 20_000);
    setToast('Đã xóa email khỏi lịch sử hoạt động.');
  }

  async function resolveQuestionReport(report, status = 'reviewed', reviewNote = '') {
    if (!firestoreAdmin) throw new Error('Bạn chưa có quyền xử lý báo cáo.');
    const payload = { status, reviewNote: String(reviewNote).slice(0, 1000) };
    if (USE_REALTIME_REPORTS && realtimeDb && realtimeApi) {
      await withTimeout(realtimeApi.update(realtimeApi.ref(realtimeDb, `questionReports/${report.id}`), { ...payload, reviewedAt: realtimeApi.serverTimestamp() }), 20_000);
    } else if (db && firestoreApi) {
      await withTimeout(firestoreApi.updateDoc(firestoreApi.doc(db, 'questionReports', report.id), { ...payload, reviewedAt: firestoreApi.serverTimestamp() }), 20_000);
    } else {
      throw new Error('Chưa kết nối database nhận báo cáo.');
    }
    setToast('Đã cập nhật trạng thái báo cáo.');
  }

  async function pushContent(nextSubjects, nextLessons, successMessage) {
    if (!db || !firestoreApi || !firestoreAdmin) return false;
    const { doc, serverTimestamp, setDoc } = firestoreApi;
    setSyncStatus('saving');
    try {
      await withTimeout(setDoc(doc(db, 'siteConfig', 'content'), { subjects: nextSubjects, lessons: nextLessons, updatedAt: serverTimestamp() }), 20_000);
      remoteSignature.current = contentSignature(nextSubjects, nextLessons);
      setSyncStatus('synced');
      if (successMessage) setToast(successMessage);
      return true;
    } catch {
      setSyncStatus('error');
      setToast('Đã lưu trên thiết bị nhưng máy chủ chưa xác nhận.');
      return false;
    }
  }

  async function removeSubject(subject) {
    if (!(await confirm({ title: `Xóa môn “${subject.title}”?`, message: 'Môn học sẽ bị ẩn khỏi danh sách công khai. Bạn vẫn có thể khôi phục sau.', confirmLabel: 'Xóa môn học', tone: 'danger' }))) return;
    markTombstone('subjects', subject.id);
    const next = subjects.map((item) => (item.id === subject.id ? { ...item, open: false, removed: true } : item));
    setSubjects(next);
    await pushContent(next, lessons, 'Đã xóa môn học.');
  }

  async function removeLesson(lesson) {
    if (!(await confirm({ title: `Xóa “${lesson.title}”?`, message: 'Bài học và câu hỏi đi kèm sẽ bị ẩn khỏi lịch học.', confirmLabel: 'Xóa bài', tone: 'danger' }))) return;
    markTombstone('lessons', lesson.id);
    const next = lessons.map((item) => (item.id === lesson.id ? { ...item, open: false, removed: true } : item));
    setLessons(next);
    await pushContent(subjects, next, 'Đã xóa bài học.');
  }

  async function restoreSubject(subject) {
    clearTombstone('subjects', subject.id);
    const next = subjects.map((item) => (item.id === subject.id ? { ...item, removed: false, open: true } : item));
    setSubjects(next);
    await pushContent(next, lessons, 'Đã khôi phục môn học.');
  }

  async function restoreLesson(lesson) {
    clearTombstone('lessons', lesson.id);
    const next = lessons.map((item) => (item.id === lesson.id ? { ...item, removed: false, open: true } : item));
    setLessons(next);
    await pushContent(subjects, next, 'Đã khôi phục bài học.');
  }

  function startLesson(lesson) {
    const subject = subjects.find((item) => item.id === lesson.subjectId);
    if (!subject || !lesson.open || !subject.open) { setToast('Bài học hoặc môn này đang tạm khóa.'); return; }
    const bankSubject = toBankSubjectId(subject.id);
    const lessonQuestions = (lesson.questions || []).filter((q) => q.prompt && q.answer).map((q, index) => ({
      id: q.id || `${lesson.id}-q${index + 1}`,
      subject: bankSubject,
      type: 'short',
      topic: lesson.title,
      number: index + 1,
      prompt: q.prompt,
      sampleAnswer: q.answer,
      explanation: q.explanation || '',
      figure: q.imageUrl ? { kind: 'image', url: q.imageUrl } : undefined,
      rawHtml: false,
    }));
    openPractice(subject.id, 'all', lessonQuestions);
  }

  async function resetProgress() {
    if (!(await confirm({ title: 'Đặt lại tiến độ?', message: 'Toàn bộ câu đã trả lời và thống kê trên thiết bị này sẽ về 0.', confirmLabel: 'Đặt lại', tone: 'danger' }))) return;
    setLegacyProgress({});
    try { localStorage.removeItem(PRACTICE_STATE_KEY); } catch { /* ignore */ }
    setPracticeMetrics({ answeredBySubject: {}, correctBySubject: {} });
    setToast('Đã đặt lại tiến độ học tập');
  }

  const currentPageTitle = ({ home: 'Tổng quan', practice: 'Luyện tập', subjects: 'Môn học', schedule: 'Lịch kiểm tra', stats: 'Tiến độ học tập', admin: 'Quản trị' })[page];
  if (!accessPolicyReady || !accessCheckReady) return <AccessStatusPage message="Đang kiểm tra quyền truy cập…" />;
  if (accessDenied) {
    return (
      <>
        <AccessDeniedPage email={signedInEmail} blocked={isEmailBlocked} inAppBrowser={inAppBrowser} showBrowserGuide={showBrowserGuide} onToast={setToast} onLogin={() => { setAuthError(''); setModal('login'); }} onLogout={logout} />
        {modal === 'login' && <LoginModal onClose={() => { setModal(''); setShowBrowserGuide(false); }} onGoogle={googleLogin} onPreview={previewLogin} preview={import.meta.env.DEV} error={authError} inAppBrowser={inAppBrowser} showBrowserGuide={showBrowserGuide} onToast={setToast} />}
      </>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <button className="brand" onClick={() => goTo('home')} aria-label="Về trang chủ">
          <span className="brand-mark"><BookOpen size={20} strokeWidth={2.2} /></span>
          <span className="brand-name">góc<span>ôn tập</span><small>STUDY CLUB · 11</small></span>
          <span className="brand-star" aria-hidden="true">✳</span>
        </button>

        <div className="sidebar-label">KHÔNG GIAN HỌC</div>
        <nav className="main-nav" aria-label="Điều hướng chính">
          <NavButton icon={<LayoutDashboard />} label="Tổng quan" selected={page === 'home'} onClick={() => goTo('home')} />
          <NavButton icon={<Target />} label="Luyện tập" selected={page === 'practice'} onClick={openPracticeHub} onPointerEnter={prefetchPracticePage} onFocus={prefetchPracticePage} count={totalQuestions} />
          <NavButton icon={<BookOpen />} label="Môn học" selected={page === 'subjects'} onClick={() => goTo('subjects')} count={visibleSubjects.length} />
          <NavButton icon={<CalendarDays />} label="Lịch kiểm tra" selected={page === 'schedule'} onClick={() => goTo('schedule')} />
          <NavButton icon={<Activity />} label="Tiến độ học" selected={page === 'stats'} onClick={() => goTo('stats')} />
        </nav>

        <div className="sidebar-label">
          <span>MÔN CỦA BẠN</span>
          <button onClick={() => goTo('subjects')} aria-label="Xem môn học"><Plus size={14} /></button>
        </div>
        <div className="side-subject-list">
          {visibleSubjects.map((subject) => (
            <button className="side-subject" key={subject.id} onClick={() => { setFilter('Tất cả'); setQuery(''); openPractice(subject.id); }}>
              <span className={`subject-dot ${subject.color}`}><SubjectIcon name={subject.icon} size={15} /></span>
              <span>{subject.title}</span>
              <i className={subject.open ? 'is-open' : ''} />
            </button>
          ))}
        </div>

        <div className="sidebar-spacer" />

        <div className="study-note">
          <div className="note-doodle" aria-hidden="true">✳</div>
          <strong>Học một chút,<br />giỏi hơn mỗi ngày.</strong>
          <span>Nhịp học của bạn, do bạn chọn.</span>
        </div>

        <div className="sidebar-user">
          {user ? (
            <>
              <Avatar user={user} className="user-avatar" />
              <div className="user-lines">
                <strong>{user.displayName || user.email?.split('@')[0]}</strong>
                <span>{admin ? 'Quản trị viên' : 'Thành viên'}</span>
              </div>
              <button className="tiny-icon" onClick={logout} title="Đăng xuất" aria-label="Đăng xuất"><LogOut size={16} /></button>
            </>
          ) : (
            <>
              <div className="user-avatar guest-avatar"><GraduationCap size={18} /></div>
              <div className="user-lines">
                <strong>Khách ghé thăm</strong>
                <span>Tiến độ lưu trên máy</span>
              </div>
              <button className="tiny-icon" onClick={() => { setAuthError(''); setModal('login'); }} title="Đăng nhập" aria-label="Đăng nhập"><ChevronRight size={17} /></button>
            </>
          )}
        </div>

        <button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Đóng menu"><X size={18} /></button>
      </aside>

      {mobileNav && <button className="mobile-backdrop" aria-label="Đóng menu" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Mở menu"><Menu size={20} /></button>
            <span className="crumb">Không gian học</span>
            <ChevronRight size={14} />
            <strong>{currentPageTitle}</strong>
          </div>
          <div className="top-actions">
            <label className="search-box">
              <Search size={16} />
              <input value={query} onChange={(event) => { setQuery(event.target.value); if (event.target.value && page !== 'subjects') goTo('subjects'); }} placeholder="Tìm môn học..." />
              <kbd>⌘ K</kbd>
            </label>
            <span className="top-divider" />
            <button className="notification-button" title="Thông báo" aria-label="Thông báo" onClick={() => setToast('Chưa có thông báo mới.')}>
              <Bell size={18} /><i />
            </button>
            {user
              ? <Avatar as="button" user={user} className="top-avatar" onClick={logout} title="Đăng xuất" aria-label="Đăng xuất" />
              : <button className="top-login" onClick={() => { setAuthError(''); setModal('login'); }}>Đăng nhập <ArrowRight size={15} /></button>}
          </div>
        </header>

        <div className="page-content" ref={pageContentRef}>
          {!user && inAppBrowser.isInApp && !inAppBannerDismissed && (
            <InAppBrowserNotice browser={inAppBrowser} variant="banner" onToast={setToast} onDismiss={() => setInAppBannerDismissed(true)} />
          )}

          <motion.div className="page-motion" key={page} variants={pageTransition} initial="initial" animate="animate">
            {page === 'home' && (
              <Dashboard
                subjects={openSubjects}
                lessons={activeLessons}
                progress={progress}
                accuracyMap={accuracyMap}
                overall={overall}
                completed={completed}
                overallAccuracy={overallAccuracy}
                onPage={goTo}
                onStart={startLesson}
                onOpenSubject={(subject) => openPractice(subject.id)}
                onSetFilter={setFilter}
                onQuery={setQuery}
              />
            )}
            {page === 'practice' && (
              <Suspense fallback={<div className="practice-loading practice-loading--slim"><Sparkles size={18} /><span>Đang mở kho câu hỏi…</span></div>}>
                <PracticePage
                  reportReady={USE_EMAIL_REPORTS || (USE_REALTIME_REPORTS ? Boolean(realtimeDb && realtimeApi) : Boolean(db && firestoreApi))}
                  reportViaEmail={USE_EMAIL_REPORTS}
                  reporterEmail={user?.email || ''}
                  updateVersion={updateVersion}
                  onApplyUpdate={applyReleaseUpdate}
                  initialSubject={practiceSubject}
                  initialType={practiceType}
                  allowedSubjects={allowedPracticeSubjects}
                  questionOverrides={questionOverrides}
                  lessonQuestions={practiceLessonQuestions}
                  onReportQuestion={reportQuestion}
                  onAnswersChange={refreshPracticeMetrics}
                  onSubjectChange={(value) => { setPracticeSubject(value); setPracticeLessonQuestions([]); }}
                  onExit={() => goTo('home')}
                />
              </Suspense>
            )}
            {page === 'subjects' && (
              <SubjectsPage
                subjects={filteredSubjects}
                query={query}
                filter={filter}
                progress={progress}
                accuracyMap={accuracyMap}
                onSetFilter={setFilter}
                onStart={(subject) => openPractice(subject.id)}
                admin={admin}
                onAdd={() => { setEditing(null); setModal('subject'); }}
              />
            )}
            {page === 'schedule' && (
              <SchedulePage lessons={activeLessons} subjects={openSubjects} onStart={startLesson} onAdd={() => { setEditing(null); setModal('lesson'); }} admin={admin} />
            )}
            {page === 'stats' && (
              <StatsPage
                subjects={openSubjects}
                progress={progress}
                correctMap={practiceMetrics.correctBySubject}
                accuracyMap={accuracyMap}
                completed={completed}
                totalCorrect={totalCorrect}
                overall={overall}
                overallAccuracy={overallAccuracy}
                onReset={resetProgress}
              />
            )}
            {page === 'admin' && (admin ? (
              <AdminPage
                subjects={visibleSubjects}
                lessons={visibleLessons}
                removedSubjects={removedSubjects}
                removedLessons={removedLessons}
                syncStatus={syncStatus}
                questionOverrides={questionOverrides}
                questionReports={questionReports}
                activeUsers={activeUsers}
                activeUsersError={activeUsersError}
                onSetUserAccess={setUserAccessDecision}
                onDeleteUserHistory={deleteUserHistory}
                accessPolicy={accessPolicy}
                accessEntries={accessEntries}
                accessPolicyReady={accessPolicyReady}
                accessPolicyError={accessPolicyError}
                onSaveAccessPolicy={saveAccessPolicy}
                cloudError={cloudContentError}
                onSaveQuestion={saveQuestion}
                onArchiveQuestion={(q) => saveQuestion({ ...q, deleted: true }, undefined, 'Đã tạm đóng câu hỏi.')}
                onRestoreQuestion={(q) => saveQuestion({ ...q, deleted: false }, undefined, 'Đã bật lại câu hỏi.')}
                onResolveReport={resolveQuestionReport}
                onEditSubject={(item) => { setEditing(item); setModal('subject'); }}
                onEditLesson={(item) => { setEditing(item); setModal('lesson'); }}
                onRemoveSubject={removeSubject}
                onRemoveLesson={removeLesson}
                onRestoreSubject={restoreSubject}
                onRestoreLesson={restoreLesson}
                onToggleSubject={(item) => setSubjects((current) => current.map((s) => (s.id === item.id ? { ...s, open: !s.open } : s)))}
                onToggleLesson={(item) => setLessons((current) => current.map((l) => (l.id === item.id ? { ...l, open: !l.open } : l)))}
                onAddSubject={() => { setEditing(null); setModal('subject'); }}
                onAddLesson={() => { setEditing(null); setModal('lesson'); }}
              />
            ) : (
              <AdminLockPage onHome={() => goTo('home')} onLogin={() => { setAuthError(''); setModal('login'); }} />
            ))}
          </motion.div>
        </div>

        <footer className="page-footer">
          <span>© {new Date().getFullYear()} Góc Ôn Tập</span>
          <span>Học vui nhé <span className="footer-heart" aria-hidden="true">♥</span></span>
          <button onClick={() => setToast(openSubjects.length ? `Đang mở ${totalQuestions} câu từ ${openSubjects.length} môn: ${openSubjects.map((s) => `${s.title} (${s.lessons})`).join(' · ')}.` : 'Hiện chưa có môn học nào đang mở.')}>
            <CircleHelp size={14} /> Trợ giúp
          </button>
        </footer>
      </main>

      {modal === 'login' && <LoginModal onClose={() => { setModal(''); setShowBrowserGuide(false); }} onGoogle={googleLogin} onPreview={previewLogin} preview={import.meta.env.DEV} error={authError} inAppBrowser={inAppBrowser} showBrowserGuide={showBrowserGuide} onToast={setToast} />}
      {modal === 'subject' && <SubjectModal subject={editing} onClose={() => { setModal(''); setEditing(null); }} onSave={saveSubject} />}
      {modal === 'lesson' && <LessonModal lesson={editing} subjects={visibleSubjects} onClose={() => { setModal(''); setEditing(null); }} onSave={saveLesson} />}

      <AnimatePresence>
        {toast && (
          <motion.div className="toast" key="toast" role="status" variants={toastMotion} initial="initial" animate="animate" exit="exit">
            <span><Check size={15} /></span>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
