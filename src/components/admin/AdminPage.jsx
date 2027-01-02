import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { CalendarDays, LockKeyhole, Pencil, Plus, Settings2, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { usePanelEntrance } from '../../motion/index.jsx';
import { PageIntro } from '../ui/PageIntro.jsx';
import { SubjectIcon } from '../ui/SubjectIcon.jsx';
import { RemovedItemsPanel } from './RemovedItemsPanel.jsx';
import { ActiveUsersPanel } from './ActiveUsersPanel.jsx';
import { AccessControlPanel } from './AccessControlPanel.jsx';
import { QuestionReportsPanel } from './QuestionReportsPanel.jsx';

const QuestionAdminPage = lazy(() => import('../../QuestionAdmin.jsx'));

const STATUS_LABELS = {
  connecting: 'ĐANG KẾT NỐI',
  saving: 'ĐANG LƯU…',
  synced: 'ĐÃ ĐỒNG BỘ',
  offline: 'ĐANG NGOẠI TUYẾN',
  error: 'LỖI ĐỒNG BỘ',
  local: 'CHỈ TRÊN THIẾT BỊ',
  missing: 'CHƯA CÓ DỮ LIỆU CLOUD',
};

export function AdminPage({
  subjects, lessons, removedSubjects = [], removedLessons = [], syncStatus,
  questionOverrides, questionReports, activeUsers, activeUsersError,
  onSetUserAccess, onDeleteUserHistory, accessPolicy, accessEntries,
  accessPolicyReady, accessPolicyError, cloudError, onSaveAccessPolicy,
  onSaveQuestion, onArchiveQuestion, onRestoreQuestion, onResolveReport,
  onEditSubject, onEditLesson, onRemoveSubject, onRemoveLesson,
  onRestoreSubject, onRestoreLesson, onToggleSubject, onToggleLesson,
  onAddSubject, onAddLesson,
}) {
  const [tab, setTab] = useState('subjects');
  const adminPanelRef = useRef(null);
  usePanelEntrance(adminPanelRef, tab);

  const syncMessage = syncStatus === 'synced'
    ? 'Firestore đang đồng bộ realtime tới mọi thiết bị. Học sinh nhận thay đổi ngay sau khi lưu.'
    : syncStatus === 'saving' || syncStatus === 'connecting'
      ? 'Đang kết nối/lưu dữ liệu cloud. Vui lòng chờ trạng thái “Đã đồng bộ” trước khi đóng trang.'
      : syncStatus === 'error'
        ? 'Không thể đọc/ghi Firestore. Thay đổi vẫn lưu cục bộ; kiểm tra cấu hình Firebase và Firestore Rules.'
        : syncStatus === 'missing'
          ? 'Chưa có dữ liệu cloud hoặc tài khoản này chưa có quyền quản trị Firestore.'
          : 'Đang chạy chế độ localStorage: các tab cùng trình duyệt cập nhật tức thì.';

  const pendingReports = questionReports.filter((report) => report.status === 'open').length;
  const knownUsersCount = useMemo(() => {
    const emails = new Set();
    activeUsers.forEach((entry) => { if (entry?.email) emails.add(String(entry.email).toLowerCase()); });
    accessEntries.forEach((entry) => { if (entry?.email) emails.add(String(entry.email).toLowerCase()); });
    return emails.size;
  }, [activeUsers, accessEntries]);

  return (
    <>
      <PageIntro
        tag="KHÔNG GIAN QUẢN LÝ"
        title={<>Bảng quản trị<span className="period">.</span></>}
        body="Quản lý môn học, bài học, ngân hàng câu hỏi, báo cáo và danh sách người dùng."
        action={
          <div className="admin-status-stack">
            <span className="admin-secure"><ShieldCheck size={15} /> CHỈ QUẢN TRỊ VIÊN</span>
            <span className={`admin-sync-badge ${syncStatus}`}><i />{STATUS_LABELS[syncStatus] || STATUS_LABELS.local}</span>
          </div>
        }
      />

      <div className="admin-callout">
        <span><Settings2 size={17} /></span>
        <div>
          <b>{syncStatus === 'synced' ? 'Đồng bộ trực tiếp đang hoạt động' : 'Trạng thái đồng bộ'}</b>
          <small>{syncMessage} {cloudError && <strong className="admin-cloud-error">{cloudError}</strong>}</small>
        </div>
      </div>

      <div className="admin-tabs">
        <button className={tab === 'subjects' ? 'active' : ''} onClick={() => setTab('subjects')}>Môn học <span>{subjects.length}</span></button>
        <button className={tab === 'lessons' ? 'active' : ''} onClick={() => setTab('lessons')}>Bài học <span>{lessons.length}</span></button>
        <button className={tab === 'questions' ? 'active' : ''} onClick={() => setTab('questions')}>Câu hỏi & đáp án</button>
        <button className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')}>Báo cáo lỗi <span>{pendingReports}</span></button>
        <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Người dùng <span>{knownUsersCount}</span></button>
        <button className={tab === 'access' ? 'active' : ''} onClick={() => setTab('access')}>Quyền truy cập</button>
      </div>

      <div className="admin-tab-view" ref={adminPanelRef}>
        {tab === 'subjects' && (
          <>
            <div className="admin-table-head">
              <div>
                <span className="eyebrow">DANH SÁCH LIÊN KẾT</span>
                <h3>Các môn học</h3>
              </div>
              <button className="primary-button" onClick={onAddSubject}><Plus size={16} /> Thêm môn học</button>
            </div>
            <div className="admin-list">
              {subjects.map((subject) => (
                <div className="admin-row" key={subject.id}>
                  <span className={`admin-row-icon ${subject.color}`}><SubjectIcon name={subject.icon} size={19} /></span>
                  <div className="admin-row-main">
                    <strong>{subject.title}</strong>
                    <small>{subject.source || subject.url || 'Tích hợp nội bộ'}</small>
                  </div>
                  <span className="admin-count">{subject.lessons} câu</span>
                  <button className={`switch ${subject.open ? 'on' : ''}`} onClick={() => onToggleSubject(subject)} aria-label="Đổi trạng thái"><i /></button>
                  <button className="row-action" onClick={() => onEditSubject(subject)} title="Chỉnh sửa"><Pencil size={15} /></button>
                  <button className="row-action danger" onClick={() => onRemoveSubject(subject)} title="Xóa"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            <RemovedItemsPanel title="Môn học đã xóa" items={removedSubjects} onRestore={onRestoreSubject} />
          </>
        )}

        {tab === 'lessons' && (
          <>
            <div className="admin-table-head">
              <div>
                <span className="eyebrow">BÀI ĐANG HIỂN THỊ</span>
                <h3>Lịch bài học & kiểm tra</h3>
              </div>
              <button className="primary-button" onClick={onAddLesson}><Plus size={16} /> Tạo bài mới</button>
            </div>
            <div className="admin-list">
              {lessons.map((lesson) => {
                const subject = subjects.find((item) => item.id === lesson.subjectId);
                return (
                  <div className="admin-row" key={lesson.id}>
                    <span className={`admin-row-icon ${subject?.color || 'blue'}`}><CalendarDays size={18} /></span>
                    <div className="admin-row-main">
                      <strong>{lesson.title}</strong>
                      <small>{subject?.title || 'Chưa chọn môn'} · {lesson.kind} · {(lesson.questions || []).length} câu</small>
                    </div>
                    <span className={`status-label ${lesson.open ? 'active' : ''}`}>{lesson.open ? 'ĐANG MỞ' : 'TẠM ĐÓNG'}</span>
                    <button className={`switch ${lesson.open ? 'on' : ''}`} onClick={() => onToggleLesson(lesson)} aria-label="Đổi trạng thái"><i /></button>
                    <button className="row-action" onClick={() => onEditLesson(lesson)} title="Chỉnh sửa"><Pencil size={15} /></button>
                    <button className="row-action danger" onClick={() => onRemoveLesson(lesson)} title="Xóa"><Trash2 size={15} /></button>
                  </div>
                );
              })}
            </div>
            <RemovedItemsPanel title="Bài học đã xóa" items={removedLessons} onRestore={onRestoreLesson} />
          </>
        )}

        {tab === 'questions' && (
          <Suspense fallback={<div className="practice-loading"><Sparkles size={20} /><span>Đang mở trình quản lý câu hỏi…</span></div>}>
            <QuestionAdminPage
              overrides={questionOverrides}
              onSaveQuestion={onSaveQuestion}
              onArchiveQuestion={onArchiveQuestion}
              onRestoreQuestion={onRestoreQuestion}
              cloudError={cloudError}
            />
          </Suspense>
        )}

        {tab === 'reports' && <QuestionReportsPanel reports={questionReports} onResolve={onResolveReport} />}
        {tab === 'users' && <ActiveUsersPanel users={activeUsers} entries={accessEntries} loadError={activeUsersError} onSetAccess={onSetUserAccess} onDeleteHistory={onDeleteUserHistory} />}
        {tab === 'access' && <AccessControlPanel policy={accessPolicy} entries={accessEntries} ready={accessPolicyReady} loadError={accessPolicyError} onSave={onSaveAccessPolicy} />}
      </div>

      <div className="admin-bottom-note">
        <LockKeyhole size={15} />
        {syncStatus === 'synced'
          ? 'Dữ liệu chính đã đồng bộ lên Firestore. Câu hỏi và báo cáo cũng cần Firestore Rules được triển khai.'
          : 'Thay đổi cục bộ chỉ xuất hiện trên thiết bị khác khi Firestore báo “Đã đồng bộ”.'}
      </div>
    </>
  );
}
