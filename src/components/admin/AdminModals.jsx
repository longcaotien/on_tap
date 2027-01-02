import { useEffect, useState } from 'react';
import { ArrowRight, CircleHelp, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { ModalPortal } from '../ui/ModalPortal.jsx';

function ImagePreview({ file, src, alt }) {
  const [preview, setPreview] = useState(src || '');
  useEffect(() => {
    if (!file) { setPreview(src || ''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file, src]);
  return preview ? <img className="question-image-preview" src={preview} alt={alt} /> : null;
}

export function SubjectModal({ subject, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    title: subject?.title || '',
    subtitle: subject?.subtitle || '',
    description: subject?.description || '',
    url: subject?.url || '',
    lessons: subject?.lessons || 0,
    chapters: subject?.chapters || '',
    label: subject?.label || 'MÔN HỌC',
    open: subject?.open ?? true,
  }));
  const [error, setError] = useState('');
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  function submit(event) {
    event.preventDefault();
    const url = form.url.trim();
    if (url && !/^https?:\/\//i.test(url)) {
      setError('Liên kết tham khảo phải bắt đầu bằng https:// hoặc http:// (hoặc để trống nếu là môn tích hợp).');
      return;
    }
    setError('');
    onSave({
      ...form,
      url,
      lessons: Math.max(0, Number(form.lessons) || 0),
      color: subject?.color || 'blue',
      icon: subject?.icon || 'flask',
    });
  }

  return (
    <ModalPortal onClose={onClose}>
      <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
        <form className="form-modal modal-card" onSubmit={submit} role="dialog" aria-modal="true">
          <div className="modal-heading">
            <div>
              <span className="eyebrow">THƯ VIỆN MÔN HỌC</span>
              <h2>{subject ? 'Chỉnh sửa môn học' : 'Thêm môn học'}</h2>
            </div>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng"><X size={19} /></button>
          </div>
          <label>
            Tên môn học
            <input required value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="Ví dụ: Sinh học" />
          </label>
          <label>
            Tên hiển thị / lớp
            <input value={form.subtitle} onChange={(e) => update('subtitle', e.target.value)} placeholder="Sinh học 11 · Học kỳ I" />
          </label>
          <label>
            Mô tả ngắn
            <textarea value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Nội dung ôn tập..." rows="2" />
          </label>
          <label>
            Liên kết tham khảo (không bắt buộc)
            <input type="text" value={form.url} onChange={(e) => update('url', e.target.value)} placeholder="https://... (để trống nếu tích hợp sẵn)" />
          </label>
          <div className="form-row">
            <label>
              Số câu hỏi
              <input type="number" min="0" value={form.lessons} onChange={(e) => update('lessons', e.target.value)} />
            </label>
            <label>
              Số chủ đề
              <input value={form.chapters} onChange={(e) => update('chapters', e.target.value)} placeholder="5 chuyên đề" />
            </label>
          </div>
          <label className="form-check">
            <input type="checkbox" checked={form.open} onChange={(e) => update('open', e.target.checked)} />
            Cho phép học sinh truy cập môn này
          </label>
          {error && <div className="auth-error"><CircleHelp size={15} /><span>{error}</span></div>}
          <div className="form-actions">
            <button type="button" className="cancel-button" onClick={onClose}>Hủy</button>
            <button type="submit" className="primary-button">{subject ? 'Lưu thay đổi' : 'Thêm môn học'} <ArrowRight size={15} /></button>
          </div>
        </form>
      </div>
    </ModalPortal>
  );
}

export function LessonModal({ lesson, subjects, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    title: lesson?.title || '',
    subjectId: lesson?.subjectId || subjects[0]?.id || '',
    detail: lesson?.detail || '',
    kind: lesson?.kind || 'Bài kiểm tra',
    open: lesson?.open ?? true,
    imageUrl: lesson?.imageUrl || '',
    imageFile: null,
    questions: (lesson?.questions || []).map((question) => ({ ...question, imageFile: null })),
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateQuestion = (index, key, value) => setForm((current) => ({
    ...current,
    questions: current.questions.map((question, i) => (i === index ? { ...question, [key]: value } : question)),
  }));

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try { await onSave(form); }
    catch (saveError) { setError(saveError.message || 'Không thể lưu bài học.'); }
    finally { setSaving(false); }
  }

  return (
    <ModalPortal onClose={() => !saving && onClose()}>
      <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
        <form className="form-modal lesson-editor modal-card" onSubmit={submit} role="dialog" aria-modal="true">
          <div className="modal-heading">
            <div>
              <span className="eyebrow">LỊCH ÔN TẬP</span>
              <h2>{lesson ? 'Chỉnh sửa bài' : 'Tạo bài học / kiểm tra'}</h2>
            </div>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng" disabled={saving}><X size={19} /></button>
          </div>
          <label>
            Tên bài học
            <input required value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="Tên bài hoặc bài kiểm tra" />
          </label>
          <div className="form-row">
            <label>
              Môn học
              <select value={form.subjectId} onChange={(event) => update('subjectId', event.target.value)}>
                {subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.title}</option>)}
              </select>
            </label>
            <label>
              Loại bài
              <select value={form.kind} onChange={(event) => update('kind', event.target.value)}>
                <option>Bài học</option>
                <option>Luyện tập</option>
                <option>Bài kiểm tra</option>
              </select>
            </label>
          </div>
          <label>
            Mô tả / số câu
            <input value={form.detail} onChange={(event) => update('detail', event.target.value)} placeholder="Ví dụ: Chương 1 · 20 câu" />
          </label>
          <fieldset className="question-editor-fieldset">
            <legend>Ảnh bìa bài học</legend>
            <ImagePreview file={form.imageFile} src={form.imageUrl} alt="Ảnh bìa bài học" />
            <label className="image-picker">
              <ImagePlus size={17} /> Chọn ảnh từ thiết bị
              <input type="file" accept="image/*" onChange={(event) => update('imageFile', event.target.files?.[0] || null)} />
            </label>
            <small style={{ display: 'block', marginTop: 6, color: 'var(--muted)', fontSize: '0.78rem' }}>
              Ảnh tối đa 5 MB. Bật Firebase Storage để học sinh xem ảnh trên thiết bị khác.
            </small>
            {form.imageUrl && (
              <button type="button" className="text-link" onClick={() => { update('imageUrl', ''); update('imageFile', null); }}>
                Gỡ ảnh bìa
              </button>
            )}
          </fieldset>
          <fieldset className="lesson-questions-fieldset">
            <legend>Câu hỏi và đáp án trong bài ({form.questions.length})</legend>
            <p>Thêm câu hỏi tự luận ngắn. Đáp án tham khảo sẽ hiện sau khi người học chọn xem.</p>
            {form.questions.map((question, index) => (
              <article className="lesson-question-editor" key={question.id || index}>
                <div className="lesson-question-editor-head">
                  <b>Câu {index + 1}</b>
                  <button type="button" className="row-action danger" onClick={() => update('questions', form.questions.filter((_, i) => i !== index))}>
                    <Trash2 size={14} /> Xóa
                  </button>
                </div>
                <label>
                  Nội dung câu hỏi
                  <textarea required rows="3" value={question.prompt || ''} onChange={(event) => updateQuestion(index, 'prompt', event.target.value)} placeholder="Nhập nội dung câu hỏi…" />
                </label>
                <label>
                  Đáp án tham khảo
                  <textarea required rows="3" value={question.answer || ''} onChange={(event) => updateQuestion(index, 'answer', event.target.value)} placeholder="Nhập đáp án…" />
                </label>
                <label>
                  Giải thích thêm
                  <textarea rows="2" value={question.explanation || ''} onChange={(event) => updateQuestion(index, 'explanation', event.target.value)} placeholder="Không bắt buộc" />
                </label>
                <label className="image-picker">
                  <ImagePlus size={16} /> Thêm hình cho câu này
                  <input type="file" accept="image/*" onChange={(event) => updateQuestion(index, 'imageFile', event.target.files?.[0] || null)} />
                </label>
                <ImagePreview file={question.imageFile} src={question.imageUrl} alt="Ảnh câu hỏi" />
              </article>
            ))}
            <button
              type="button"
              className="outline-button"
              onClick={() => update('questions', [...form.questions, { prompt: '', answer: '', explanation: '', imageUrl: '', imageFile: null }])}
            >
              <Plus size={15} /> Thêm câu hỏi và đáp án
            </button>
          </fieldset>
          <label className="form-check">
            <input type="checkbox" checked={form.open} onChange={(event) => update('open', event.target.checked)} />
            Mở bài ngay sau khi lưu
          </label>
          {error && <div className="auth-error">{error}</div>}
          <div className="form-actions">
            <button type="button" className="cancel-button" onClick={onClose} disabled={saving}>Hủy</button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Đang tải ảnh và lưu…' : lesson ? 'Lưu thay đổi' : 'Tạo bài'} <ArrowRight size={15} />
            </button>
          </div>
        </form>
      </div>
    </ModalPortal>
  );
}
