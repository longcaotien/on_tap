export const subjectDefaults = [
  { id: 'bio', title: 'Sinh học', subtitle: 'Sinh học 11 · BioMaster', color: 'sage', icon: 'leaf', label: 'BIOLOGY', chapters: '5 chuyên đề', lessons: 136, description: 'Quang hợp, hô hấp, tiêu hóa và hệ tuần hoàn.', url: 'https://longcaotien.github.io/on_tap_sinh_hoc/', open: true, source: 'longcaotien/on_tap_sinh_hoc' },
  { id: 'physics', title: 'Vật lý', subtitle: 'Vật lý 11 · Cuối kỳ I (2026–2027)', color: 'blue', icon: 'atom', label: 'PHYSICS', chapters: '6 chuyên đề', lessons: 91, description: 'Dao động điều hòa, sóng cơ, sóng điện từ & giao thoa (75 TN · 16 Đ/S).', url: 'https://longcaotien.github.io/on_tn_ly/', open: true, source: 'longcaotien/on_tn_ly' },
  { id: 'physicsExtra', title: 'Vật lý làm thêm', subtitle: 'Vật lý 11 · TN, Đúng/Sai & Tự luận', color: 'teal', icon: 'atom', label: 'PHYSICS+', chapters: 'Đề 2–7 + bổ sung', lessons: 167, description: 'Tổng hợp 108 câu Trắc nghiệm, 23 câu Đúng/Sai & 36 câu Tự luận/TLN có hình vẽ và lời giải chi tiết.', url: '', open: true, source: 'Đề ôn tập Cuối kỳ I' },
  { id: 'chem', title: 'Hóa học', subtitle: 'Hóa học 11 · Học kỳ I', color: 'coral', icon: 'flask', label: 'CHEMISTRY', chapters: 'Theo chuyên đề', lessons: 90, description: 'Trắc nghiệm và đúng – sai, kèm giải thích chi tiết.', url: 'https://longcaotien.github.io/on_tap_hh/', open: true, source: 'longcaotien/on_tap_hh' },
  { id: 'informatics', title: 'Tin học', subtitle: 'Tin học 11 · Cuối học kỳ I', color: 'violet', icon: 'monitor', label: 'INFORMATICS', chapters: 'Bài 9, 11, 12, 13', lessons: 40, description: 'An toàn trên Internet, cơ sở dữ liệu và CSDL quan hệ (30 TN · 2 Đ/S · 8 trả lời ngắn).', url: '', open: true, source: 'Đề cương ôn tập cuối HK1' },
];

export const seedLessons = [
  { id: 'lesson-bio', subjectId: 'bio', title: 'Hệ tuần hoàn ở động vật', detail: 'Bài 10 · Ôn tập trọng tâm', kind: 'Bài học', open: true },
  { id: 'lesson-phys', subjectId: 'physics', title: 'Ôn tập Cuối kỳ 1 · Vật lý 11', detail: 'Dao động & Sóng · 75 câu trắc nghiệm · 16 đúng/sai', kind: 'Bài kiểm tra', open: true },
  { id: 'lesson-phys-extra', subjectId: 'physicsExtra', title: 'Vật lý 11 làm thêm · Đầy đủ 3 phần', detail: 'Đề 2–7 & trang bổ sung · 108 trắc nghiệm · 23 đúng/sai · 36 tự luận/TLN', kind: 'Bài tập thêm', open: true },
  { id: 'lesson-it', subjectId: 'informatics', title: 'Tin học 11 · Ôn tập Cuối học kỳ I', detail: '30 trắc nghiệm · 2 đúng/sai · 8 trả lời ngắn', kind: 'Bài kiểm tra', open: true },
  { id: 'lesson-chem', subjectId: 'chem', title: 'Hóa học 11 · Học kỳ I', detail: '80 câu trắc nghiệm · 10 câu đúng/sai', kind: 'Bài kiểm tra', open: true },
];

export const SUBJECTS_KEY = 'ontap-hub-subjects-v1';
export const LESSONS_KEY = 'ontap-hub-lessons-v1';
export const PROGRESS_KEY = 'ontap-hub-progress-v1';
export const PRACTICE_STATE_KEY = 'ontap-hub-practice-state-v1';
export const TOMBSTONE_KEY = 'ontap-hub-tombstones-v1';

export const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || 'admin@example.com').toLowerCase();
export const USE_REALTIME_REPORTS = Boolean(import.meta.env.VITE_FIREBASE_DATABASE_URL);
export const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
export const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
export const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';
export const USE_EMAIL_REPORTS = Boolean(EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY);

export const toBankSubjectId = (id) => ({ bio: 'biology', chem: 'chemistry' })[id] || id;
export const toAppSubjectId = (id) => ({ biology: 'bio', chemistry: 'chem' })[id] || id;

export function readTombstones() {
  try {
    const value = JSON.parse(localStorage.getItem(TOMBSTONE_KEY));
    const pick = (kind) => (value && value[kind] && typeof value[kind] === 'object' && !Array.isArray(value[kind]) ? value[kind] : {});
    return { subjects: pick('subjects'), lessons: pick('lessons') };
  } catch {
    return { subjects: {}, lessons: {} };
  }
}

export function writeTombstones(next) {
  try { localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(next)); } catch { /* ignore storage errors */ }
}

export function markTombstone(kind, id) {
  if (!id) return;
  const next = readTombstones();
  next[kind][id] = Date.now();
  writeTombstones(next);
}

export function clearTombstone(kind, id) {
  if (!id) return;
  const next = readTombstones();
  if (!next[kind][id]) return;
  delete next[kind][id];
  writeTombstones(next);
}

export function applyTombstones(list, kind) {
  const map = readTombstones()[kind];
  if (!Object.keys(map).length) return list;
  return list.map((item) => (item && map[item.id] ? { ...item, open: false, removed: true } : item));
}

export function readStore(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function normalizeRecords(value, fallback, requiredFields) {
  if (!Array.isArray(value)) return fallback;
  return value.filter((item) => item && typeof item === 'object' && !Array.isArray(item) && requiredFields.every((field) => typeof item[field] === 'string'));
}

export function normalizeSubjects(value) {
  const extraDefault = subjectDefaults.find((item) => item.id === 'physicsExtra');
  return normalizeRecords(value, subjectDefaults, ['id', 'title']).map((item) => {
    if (item.id === 'physics' && item.subtitle === 'Vật lý 11 · Sóng & Ánh sáng' && Number(item.lessons) === 40) {
      return { ...item, ...subjectDefaults[1], open: item.open ?? true };
    }
    if (item.id === 'physicsExtra' && extraDefault && Number(item.lessons) === 59 && item.subtitle === 'Vật lý 11 · Đúng/Sai & Tự luận') {
      return { ...item, ...extraDefault, open: item.open ?? true };
    }
    return item;
  });
}

export function normalizeLessons(value) {
  const extraLesson = seedLessons.find((item) => item.id === 'lesson-phys-extra');
  return normalizeRecords(value, seedLessons, ['id', 'subjectId', 'title']).map((item) => {
    if (item.id === 'lesson-phys' && item.title === 'Sóng cơ & thông số sóng' && item.detail === 'Chương Sóng · 32 câu trắc nghiệm') {
      return { ...item, ...seedLessons[1], open: item.open ?? true };
    }
    if (item.id === 'lesson-phys-extra' && extraLesson && item.title === 'Vật lý 11 làm thêm · Đúng/Sai & Tự luận') {
      return { ...item, ...extraLesson, open: item.open ?? true };
    }
    return item;
  });
}

export function normalizeProgress(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

export function normalizeSubjectsSynced(value) {
  return applyTombstones(normalizeSubjects(value), 'subjects');
}

export function normalizeLessonsSynced(value) {
  return applyTombstones(normalizeLessons(value), 'lessons');
}

export const QUESTION_OVERRIDE_FIELDS = [
  'id', 'subject', 'type', 'topic', 'number', 'prompt', 'options', 'answer',
  'sampleAnswer', 'explanation', 'figure', 'rawHtml', 'deleted', 'topicKey',
  'statements', 'items', 'maxChoices',
];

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

export function buildQuestionOverridePayload(question, figure) {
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

export function withTimeout(promise, ms, label = 'timeout') {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error(label), { code: 'deadline-exceeded' })), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

export function describeQuestionWriteError(error) {
  const code = String(error?.code || '').toLowerCase();
  const message = String(error?.message || '').toLowerCase();
  if (code.includes('permission-denied') || code.includes('permission_denied')) {
    return 'Firestore từ chối quyền ghi (permission-denied). Kiểm tra tài khoản quản trị đã xác minh email, email khớp VITE_ADMIN_EMAIL và Rules của questionOverrides đã triển khai.';
  }
  if (code.includes('unauthenticated')) return 'Phiên đăng nhập Firebase đã hết hạn. Tải lại trang rồi đăng nhập lại bằng tài khoản quản trị.';
  if (code.includes('resource-exhausted') || message.includes('quota')) return 'Firestore đã hết hạn mức (resource-exhausted). Chờ hạn mức miễn phí được làm mới rồi thử lại.';
  if (code.includes('unavailable') || code.includes('network') || message.includes('offline')) return 'Không kết nối được Firestore. Thay đổi chưa gửi lên máy chủ — kiểm tra mạng rồi thử lại.';
  if (code.includes('invalid-argument')) return 'Dữ liệu câu hỏi không hợp lệ với Firestore (invalid-argument). Tải lại trang rồi sửa lại.';
  if (error?.message) return `Không lưu được thay đổi: ${error.message}`;
  return 'Không lưu được thay đổi câu hỏi.';
}

export function hasGoogleLogin(user) {
  return Boolean(user?.email && user.emailVerified && user.providerData?.some((provider) => provider.providerId === 'google.com'));
}

export function contentSignature(subjects, lessons) {
  return JSON.stringify({ subjects, lessons });
}

export const validEmailAddress = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function normalizeAccessPolicy(value = {}) {
  return { mode: value && value.mode === 'allowlist' ? 'allowlist' : 'all' };
}
