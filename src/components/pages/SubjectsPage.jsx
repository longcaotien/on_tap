import { Plus, Search } from 'lucide-react';
import { PageIntro } from '../ui/PageIntro.jsx';
import { SubjectCard } from './Dashboard.jsx';

export function SubjectsPage({
  subjects,
  query,
  filter,
  progress = {},
  accuracyMap = {},
  onSetFilter,
  onStart,
  admin,
  onAdd,
}) {
  const filters = [
    { id: 'Tất cả', count: subjects.length },
    { id: 'Đang mở', count: subjects.filter((s) => s.open).length },
    { id: 'Đang học', count: subjects.filter((s) => Number(progress[s.id] || 0) > 0).length },
  ];

  const displayed = subjects.filter((subject) => {
    if (filter === 'Đang mở') return subject.open;
    if (filter === 'Đang học') return Number(progress[subject.id] || 0) > 0;
    return true;
  });

  return (
    <>
      <PageIntro
        tag="THƯ VIỆN HỌC TẬP"
        title={<>Môn học của bạn<span className="period">.</span></>}
        body="Tất cả các môn đang được mở với bộ câu hỏi tích hợp. Theo dõi tiến độ thực tế và tiếp tục ngay khi sẵn sàng."
        action={admin && (
          <button className="primary-button" onClick={onAdd}>
            <Plus size={16} /> Thêm môn học
          </button>
        )}
      />

      <div className="subject-toolbar">
        <div className="filter-pills" role="tablist" aria-label="Lọc môn học">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={filter === item.id ? 'active' : ''}
              onClick={() => onSetFilter?.(item.id)}
            >
              {item.id}<span>{item.count}</span>
            </button>
          ))}
        </div>
        <span className="result-count">
          {query ? `Kết quả cho “${query}” · ${displayed.length} môn` : `${displayed.length} môn học`}
        </span>
      </div>

      {displayed.length ? (
        <div className="subject-grid">
          {displayed.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              progress={progress[subject.id] || 0}
              accuracy={accuracyMap[subject.id] ?? null}
              onClick={() => onStart(subject)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-panel">
          <Search size={26} />
          <h3>Chưa tìm thấy môn học</h3>
          <p>Thử đổi từ khóa tìm kiếm hoặc chuyển sang bộ lọc “Tất cả”.</p>
        </div>
      )}
    </>
  );
}
