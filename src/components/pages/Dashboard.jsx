import { Activity, ArrowRight, BookOpen, CalendarDays, Link2, LockKeyhole, Sparkles, Target } from 'lucide-react';
import { BlurText, CountUp, MagneticButton, ShinyText, SoftAurora, SpotlightCard } from '../reactbits/index.js';
import { SubjectIcon } from '../ui/SubjectIcon.jsx';
import { FocusTimer } from '../ui/FocusTimer.jsx';
import { EmptyNotice } from '../ui/EmptyState.jsx';

export function SubjectCard({ subject, progress = 0, accuracy = null, onClick }) {
  const total = Number(subject.lessons || 0);
  const done = Math.min(total, Number(progress || 0));
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <SpotlightCard as="article" className={`subject-card ${subject.color}`}>
      <div className="card-top">
        <span className="subject-icon"><SubjectIcon name={subject.icon} size={21} /></span>
        <span className={`open-pill ${subject.open ? '' : 'closed'}`}>
          <i />{subject.open ? 'ĐANG MỞ' : 'TẠM ĐÓNG'}
        </span>
      </div>
      <span className="card-label">{subject.label}</span>
      <h3>{subject.title}</h3>
      <p className="subject-subtitle">{subject.subtitle}</p>
      <p className="subject-description">{subject.description}</p>
      <div className="card-meta">
        <span><BookOpen size={14} /> {subject.chapters}</span>
        <span><Target size={14} /> {total} câu</span>
        {accuracy !== null && <span><Sparkles size={14} /> {accuracy}% đúng</span>}
      </div>
      <div className="card-progress">
        <div className="progress-caption">
          <span>Tiến độ · {done}/{total}</span>
          <b>{percent}%</b>
        </div>
        <div className="progress-track">
          <i style={{ width: `${percent}%` }} />
        </div>
      </div>
      <button className="card-open" onClick={onClick} disabled={!subject.open}>
        {subject.open ? <>Vào ôn tập <ArrowRight size={16} /></> : <>Chưa mở <LockKeyhole size={15} /></>}
      </button>
    </SpotlightCard>
  );
}

export function Dashboard({
  subjects,
  lessons,
  progress,
  accuracyMap = {},
  overall,
  completed,
  overallAccuracy = null,
  onPage,
  onStart,
  onOpenSubject,
  onSetFilter,
  onQuery,
}) {
  const hour = new Date().getHours();
  const greeting = hour < 11 ? 'Chào buổi sáng' : hour < 17 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const day = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const totalQuestions = subjects.reduce((total, subject) => total + Number(subject.lessons || 0), 0);

  return (
    <div className="dashboard-scope">
      <div className="welcome-line">
        <span className="eyebrow">
          <span className="live-dot" /> {greeting} · {day}
        </span>
        <button className="quick-link" onClick={() => onPage('schedule')}>
          Xem lịch học <ArrowRight size={14} />
        </button>
      </div>

      <section className="hero-card">
        <SoftAurora />
        <div className="hero-copy">
          <span className="hero-kicker">
            <Sparkles size={13} />
            <ShinyText>CHẬM MÀ CHẮC · HỌC KỲ I</ShinyText>
          </span>
          <h1>
            <BlurText text="Mỗi ngày một chút," delay={0.04} />
            <br />
            <em><BlurText text="giỏi hơn một chút." delay={0.22} /></em>
          </h1>
          <p>
            Không gian ôn tập gọn gàng cho {subjects.length} môn học lớp 11. Công thức, đồ thị, hình vẽ minh họa và lời giải đều nằm trọn một nơi.
          </p>
          <div className="hero-cta-row">
            <MagneticButton
              type="button"
              className="hero-button"
              onClick={() => {
                onSetFilter('Đang mở');
                onQuery('');
                onPage('subjects');
              }}
            >
              Khám phá môn học <ArrowRight size={16} />
            </MagneticButton>
            <button type="button" className="hero-button-ghost" onClick={() => onPage('stats')}>
              Xem tiến độ
            </button>
          </div>
          <div className="hero-footnote">
            <span className="avatar-stack" aria-hidden="true"><i>✿</i><i>✎</i><i>☼</i></span>
            <span>Tự lưu tiến độ ngay trên thiết bị của bạn.</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-deck-card">
            <div className="hero-deck-top">
              <span className="eyebrow">KHO ĐỀ TÍCH HỢP</span>
              <span className="hero-deck-badge">{totalQuestions} CÂU</span>
            </div>
            <p className="hero-deck-title">Trắc nghiệm · Đúng/Sai · Tự luận ngắn</p>
            <div className="hero-subject-chips">
              {subjects.slice(0, 5).map((subject) => (
                <span key={subject.id} className={`hero-subject-chip ${subject.color}`}>
                  <SubjectIcon name={subject.icon} size={13} /> {subject.title}
                </span>
              ))}
            </div>
          </div>
          <div className="hero-mini-note">
            <span>{overall}%</span>
            <small>
              <strong>{completed} câu đã luyện</strong>
              {overallAccuracy !== null ? ` · ${overallAccuracy}% chính xác` : ' · Bắt đầu ngay'}
            </small>
          </div>
        </div>
      </section>

      <section className="stat-strip" aria-label="Tổng quan số liệu">
        <div className="stat-cell">
          <span className="stat-icon stat-purple"><BookOpen size={18} /></span>
          <div>
            <small>MÔN ĐANG MỞ</small>
            <strong><CountUp value={subjects.length} /><i>môn</i></strong>
          </div>
        </div>
        <div className="stat-cell">
          <span className="stat-icon stat-orange"><Target size={18} /></span>
          <div>
            <small>KHO CÂU HỎI</small>
            <strong><CountUp value={totalQuestions} /><i>câu</i></strong>
          </div>
        </div>
        <div className="stat-cell">
          <span className="stat-icon stat-blue"><Sparkles size={18} /></span>
          <div>
            <small>ĐỘ CHÍNH XÁC</small>
            <strong>{overallAccuracy !== null ? <><CountUp value={overallAccuracy} /><i>%</i></> : <i>Chưa có</i>}</strong>
          </div>
        </div>
        <div className="stat-cell">
          <div className="progress-ring" style={{ '--progress': `${overall}%` }}>
            <span>{overall}%</span>
          </div>
          <div>
            <small>ĐÃ HOÀN THÀNH</small>
            <strong><CountUp value={completed} /><i>câu</i></strong>
          </div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <div>
            <span className="eyebrow">LỐI VÀO NHANH</span>
            <h2>Môn đang mở <span className="tiny-star" aria-hidden="true">✳</span></h2>
            <p>Chọn một môn để tiếp tục từ câu hỏi bạn đang dừng lại.</p>
          </div>
          <button className="text-link" onClick={() => onPage('subjects')}>
            Tất cả môn học <ArrowRight size={15} />
          </button>
        </div>
        <div className="subject-grid">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              progress={progress[subject.id] || 0}
              accuracy={accuracyMap[subject.id] ?? null}
              onClick={() => onOpenSubject(subject)}
            />
          ))}
        </div>
      </section>

      <section className="lower-grid">
        <div className="panel-card">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">BẮT NHỊP HỌC TẬP</span>
              <h3>Bài học & kiểm tra</h3>
            </div>
            <button className="icon-soft" onClick={() => onPage('schedule')} aria-label="Mở lịch học">
              <ArrowRight size={17} />
            </button>
          </div>
          {lessons.length ? (
            <div className="lesson-list">
              {lessons.slice(0, 4).map((lesson) => {
                const subject = subjects.find((item) => item.id === lesson.subjectId);
                return (
                  <button className="lesson-row" key={lesson.id} onClick={() => onStart(lesson)}>
                    <span className={`lesson-type-icon ${subject?.color || 'blue'}`}>
                      <SubjectIcon name={subject?.icon || 'flask'} size={18} />
                    </span>
                    <span className="lesson-text">
                      <strong>{lesson.title}</strong>
                      <small>{lesson.detail}</small>
                    </span>
                    <span className="lesson-status"><i />{lesson.kind}</span>
                    <ArrowRight size={16} className="lesson-arrow" />
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyNotice text="Chưa có bài học hoặc kiểm tra nào được mở." />
          )}
          <button className="schedule-link" onClick={() => onPage('schedule')}>
            <CalendarDays size={15} /> Xem toàn bộ lịch học <ArrowRight size={14} />
          </button>
        </div>

        <FocusTimer />
      </section>

      <div className="integration-note">
        <span className="integration-icon"><Link2 size={17} /></span>
        <span>
          <b>{subjects.length} môn học, một không gian duy nhất.</b> Toàn bộ {totalQuestions} câu hỏi, hình vẽ và lời giải đã được tích hợp trực tiếp trong khu vực Luyện tập.
        </span>
        <button onClick={() => onPage('subjects')}>
          Khám phá <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
