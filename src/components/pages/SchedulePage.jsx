import { ArrowRight, Plus } from 'lucide-react';
import { PageIntro } from '../ui/PageIntro.jsx';
import { SubjectIcon } from '../ui/SubjectIcon.jsx';
import { EmptyNotice } from '../ui/EmptyState.jsx';

export function SchedulePage({ lessons, subjects, onStart, onAdd, admin }) {
  const openLessons = lessons.filter((lesson) => lesson.open && subjects.some((subject) => subject.id === lesson.subjectId && subject.open));

  return (
    <>
      <PageIntro
        tag="KẾ HOẠCH ÔN TẬP"
        title={<>Lịch kiểm tra<span className="period">.</span></>}
        body="Theo dõi những bài luyện tập và bài kiểm tra đang mở để chủ động ôn theo nhịp riêng."
        action={admin && (
          <button className="primary-button" onClick={onAdd}>
            <Plus size={16} /> Tạo bài mới
          </button>
        )}
      />

      <div className="schedule-summary">
        <div>
          <span className="summary-symbol" aria-hidden="true">✳</span>
          <div>
            <small>ĐANG MỞ</small>
            <strong>{openLessons.length} bài</strong>
          </div>
        </div>
        <div className="summary-copy">Bắt đầu bất cứ lúc nào — tiến độ được lưu tự động trên máy.</div>
      </div>

      <div className="schedule-layout">
        <div>
          <div className="schedule-title">
            <div>
              <span className="eyebrow">CÓ THỂ BẮT ĐẦU NGAY</span>
              <h3>Bài đang mở</h3>
            </div>
            <span className="count-chip">{openLessons.length} bài</span>
          </div>
          {openLessons.length ? (
            <div className="schedule-list">
              {openLessons.map((lesson) => {
                const subject = subjects.find((item) => item.id === lesson.subjectId);
                return (
                  <div className="schedule-item" key={lesson.id}>
                    <div className={`schedule-subject-icon ${subject?.color || 'blue'}`}>
                      <SubjectIcon name={subject?.icon || 'flask'} size={20} />
                    </div>
                    <div className="schedule-details">
                      {lesson.imageUrl && <img className="lesson-cover-thumb" src={lesson.imageUrl} alt="" loading="lazy" />}
                      <span className="eyebrow">{subject?.title || 'Môn học'} · {lesson.kind}</span>
                      <h3>{lesson.title}</h3>
                      <p>{lesson.detail}</p>
                      {(lesson.questions || []).length > 0 && <small>{lesson.questions.length} câu hỏi có lời giải</small>}
                    </div>
                    <span className="open-pill"><i /> ĐANG MỞ</span>
                    <button className="outline-button" onClick={() => onStart(lesson)}>
                      Bắt đầu <ArrowRight size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyNotice text="Hiện chưa có bài nào đang mở. Quản trị viên có thể thêm bài mới." />
          )}
        </div>

        <aside className="schedule-aside">
          <span className="aside-sticker" aria-hidden="true">✎</span>
          <span className="eyebrow">GÓC GHI CHÚ</span>
          <h3>Nhịp học<br />của riêng bạn.</h3>
          <p>Chia bài lớn thành những phần nhỏ 25 phút. Hoàn thành đều mỗi ngày hiệu quả hơn nhiều so với học dồn.</p>
          <div className="aside-rule" />
          <div className="aside-tip"><span>01</span> Bắt đầu từ chuyên đề bạn thấy thú vị nhất.</div>
          <div className="aside-tip"><span>02</span> Lọc riêng các câu “Làm sai” trong trang Luyện tập để ôn sâu.</div>
          <div className="aside-tip"><span>03</span> Dùng phím tắt A–D và mũi tên ← → để làm nhanh hơn.</div>
        </aside>
      </div>
    </>
  );
}
