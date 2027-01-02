import { LockKeyhole, Sparkles, Target } from 'lucide-react';
import { PageIntro } from '../ui/PageIntro.jsx';
import { SubjectIcon } from '../ui/SubjectIcon.jsx';

export function StatsPage({ subjects, progress, correctMap = {}, accuracyMap = {}, completed, totalCorrect = 0, overall, overallAccuracy = null, onReset }) {
  return (
    <>
      <PageIntro
        tag="NHÌN LẠI HÀNH TRÌNH"
        title={<>Tiến độ học tập<span className="period">.</span></>}
        body="Số liệu tổng hợp trực tiếp từ các câu hỏi bạn đã trả lời và tự đánh giá trong trang Luyện tập."
        action={
          <button className="outline-button" onClick={onReset}>
            Đặt lại tiến độ
          </button>
        }
      />

      <div className="stats-hero">
        <div className="stats-circle" style={{ '--progress': `${overall}%` }}>
          <div>
            <strong>{overall}%</strong>
            <span>HOÀN THÀNH</span>
          </div>
        </div>
        <div className="stats-hero-copy">
          <span className="eyebrow">TỔNG QUAN CỦA BẠN</span>
          <h2>{completed === 0 ? 'Chặng đường mới bắt đầu.' : 'Bạn đang đi rất đúng hướng.'}</h2>
          <p>
            {completed === 0
              ? 'Hãy mở một môn học và trả lời vài câu đầu tiên — kết quả và độ chính xác sẽ tự động cập nhật tại đây.'
              : `Bạn đã luyện ${completed} câu hỏi với ${totalCorrect} câu trả lời đúng. Cứ duy trì nhịp học mỗi ngày nhé!`}
          </p>
          <div className="stats-kpi-pills">
            <span className="stats-kpi-pill"><Target size={14} /> {completed} câu đã làm</span>
            {overallAccuracy !== null && <span className="stats-kpi-pill"><Sparkles size={14} /> {overallAccuracy}% chính xác</span>}
          </div>
          <span className="stats-local-note">
            <LockKeyhole size={14} /> Tiến độ được lưu cục bộ trên trình duyệt này
          </span>
        </div>
        <div className="stats-doodle" aria-hidden="true">✦</div>
      </div>

      <div className="stats-title-row">
        <div>
          <span className="eyebrow">THEO TỪNG MÔN</span>
          <h3>Hành trình môn học</h3>
        </div>
        <span className="count-chip">{subjects.length} môn</span>
      </div>

      <div className="stats-subject-list">
        {subjects.map((subject) => {
          const count = Number(progress[subject.id] || 0);
          const total = Number(subject.lessons || 0);
          const percent = total ? Math.min(100, Math.round((count / total) * 100)) : 0;
          const right = Number(correctMap[subject.id] || 0);
          const acc = accuracyMap[subject.id];
          return (
            <div className={`stats-subject ${subject.color}`} key={subject.id}>
              <span className={`stats-subject-icon ${subject.color}`}>
                <SubjectIcon name={subject.icon} size={19} />
              </span>
              <div className="stats-subject-main">
                <div>
                  <strong>{subject.title}</strong>
                  <span>
                    {count} / {total} câu đã làm{count > 0 ? ` · ${right} đúng (${acc}%)` : ''}
                  </span>
                </div>
                <div className="progress-track">
                  <i style={{ width: `${percent}%` }} />
                </div>
              </div>
              <b className="stats-percent">{percent}%</b>
            </div>
          );
        })}
      </div>
    </>
  );
}
