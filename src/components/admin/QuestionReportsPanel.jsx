import { useState } from 'react';
import { Flag } from 'lucide-react';

function formatReportDate(value) {
  const date = value?.toDate?.() || (typeof value === 'number' ? new Date(value) : null);
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString('vi-VN') : 'Vừa gửi';
}

function ReportReviewCard({ report, saving, onUpdate }) {
  const [note, setNote] = useState(report.reviewNote || '');
  return (
    <article className={`report-review-card ${report.status === 'open' ? 'needs-review' : ''}`}>
      <div className="report-review-head">
        <span className={`status-label ${report.status === 'open' ? '' : 'active'}`}>
          {report.status === 'open' ? 'CHỜ XEM XÉT' : 'ĐÃ XEM XÉT'}
        </span>
        <span>{report.subject} · {report.topic}</span>
        <time>{formatReportDate(report.createdAt)}</time>
      </div>
      <h3>{report.reason || 'Báo cáo câu hỏi'}</h3>
      <p className="report-question-copy">{report.prompt}</p>
      {report.details && <p className="report-details"><b>Ghi chú:</b> {report.details}</p>}
      {report.reporterEmail && (
        <p className="report-contact">
          <b>Email người gửi:</b> <a href={`mailto:${encodeURIComponent(report.reporterEmail)}`}>{report.reporterEmail}</a>
        </p>
      )}
      <label className="report-review-note">
        Ghi chú xử lý
        <textarea rows="2" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ví dụ: Đã sửa đáp án và giải thích…" />
      </label>
      <div>
        <button className="outline-button" disabled={saving} onClick={() => onUpdate(report, report.status === 'open' ? 'reviewed' : 'open', note)}>
          {saving ? 'Đang lưu…' : report.status === 'open' ? 'Đánh dấu đã xem' : 'Mở lại báo cáo'}
        </button>
      </div>
    </article>
  );
}

export function QuestionReportsPanel({ reports, onResolve }) {
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');

  async function update(report, status, note) {
    setSavingId(report.id);
    setError('');
    try { await onResolve(report, status, note); }
    catch (saveError) { setError(saveError.message || 'Không thể cập nhật báo cáo.'); }
    finally { setSavingId(''); }
  }

  if (!reports.length) {
    return (
      <div className="empty-panel">
        <Flag size={25} />
        <h3>Chưa có báo cáo</h3>
        <p>Báo cáo học sinh gửi sẽ xuất hiện tại đây khi Firestore hoặc Realtime Database được bật.</p>
      </div>
    );
  }

  return (
    <section className="report-review-list">
      <div className="admin-table-head">
        <div>
          <span className="eyebrow">TIẾP NHẬN TỪ NGƯỜI HỌC</span>
          <h3>{reports.filter((report) => report.status === 'open').length} báo cáo cần xem</h3>
        </div>
      </div>
      {error && <p className="admin-cloud-error">{error}</p>}
      {reports.map((report) => (
        <ReportReviewCard key={report.id} report={report} saving={savingId === report.id} onUpdate={update} />
      ))}
    </section>
  );
}
