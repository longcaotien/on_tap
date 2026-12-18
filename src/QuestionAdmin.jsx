import { useMemo, useState } from 'react';
import { Archive, Check, ImagePlus, Pencil, Plus, Search, X } from 'lucide-react';
import bank from './data/questionBank.json';

const subjectNames = { biology: 'Sinh học', physics: 'Vật lý', chemistry: 'Hóa học' };
const typeNames = { mcq: 'Trắc nghiệm', truefalse: 'Đúng – Sai', short: 'Trả lời ngắn' };
const newQuestion = () => ({ id: '', subject: 'biology', type: 'mcq', topic: '', topicKey: '', number: 1, prompt: '', options: ['', '', '', ''], answer: 0, statements: [], items: [], sampleAnswer: '', maxChoices: 0, explanation: '', rawHtml: false, figure: null, imageUrl: '', imageFile: null, clearImage: false });

function toForm(question) {
  const base = newQuestion();
  return {
    ...base,
    ...question,
    options: Array.isArray(question.options) ? question.options : base.options,
    statements: Array.isArray(question.statements) ? question.statements : [],
    items: Array.isArray(question.items) ? question.items : [],
    imageUrl: question.figure?.kind === 'image' ? question.figure.url || '' : '',
    imageFile: null,
    clearImage: false,
  };
}

function promptText(value = '') { return String(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }

export default function QuestionAdminPage({ overrides = [], onSaveQuestion, onArchiveQuestion, cloudError = '' }) {
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const overrideMap = useMemo(() => new Map(overrides.map((question) => [question.id, question])), [overrides]);
  const questions = useMemo(() => {
    const merged = new Map(bank.questions.map((question) => [question.id, question]));
    for (const override of overrides) {
      if (override.deleted) merged.delete(override.id);
      else merged.set(override.id, { ...merged.get(override.id), ...override });
    }
    return [...merged.values()];
  }, [overrides]);
  const filtered = questions.filter((question) => {
    const matchesSubject = subjectFilter === 'all' || question.subject === subjectFilter;
    const matchesText = `${question.topic || ''} ${question.prompt || ''} ${question.id}`.toLowerCase().includes(search.toLowerCase());
    return matchesSubject && matchesText;
  });

  async function save(form) {
    if (!form.prompt.trim()) { setError('Nhập nội dung câu hỏi trước khi lưu.'); return; }
    let payload = {
      id: form.id || `custom-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
      subject: form.subject,
      type: form.type,
      topic: form.topic.trim() || 'Chưa phân loại',
      topicKey: form.topicKey.trim() || form.topic.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      number: Math.max(1, Number(form.number) || 1),
      prompt: form.prompt.trim(),
      explanation: form.explanation.trim(),
      rawHtml: form.rawHtml,
      figure: form.clearImage ? null : form.figure || null,
    };
    if (form.type === 'mcq') {
      payload.options = form.options.map((option) => option.trim()).filter(Boolean);
      payload.answer = Number(form.answer);
      if (payload.options.length < 2 || payload.answer >= payload.options.length) { setError('Trắc nghiệm cần ít nhất hai lựa chọn và đáp án hợp lệ.'); return; }
    } else if (form.type === 'truefalse') {
      payload.statements = form.statements.filter((statement) => statement.text.trim()).map((statement, index) => ({ ...statement, label: statement.label || String.fromCharCode(97 + index), text: statement.text.trim(), explanation: statement.explanation || '', answer: Boolean(statement.answer) }));
      if (!payload.statements.length) { setError('Thêm ít nhất một nhận định đúng/sai.'); return; }
    } else {
      payload.sampleAnswer = form.sampleAnswer.trim();
      if (form.items.length) {
        payload.items = form.items.filter((item) => item.text.trim()).map((item) => ({ text: item.text.trim(), isTarget: item.isTarget !== false, note: item.note || '' }));
        payload.answer = Math.max(0, Number(form.answer) || 0);
        payload.maxChoices = Number(form.maxChoices) || payload.items.length;
      } else if (!payload.sampleAnswer) {
        setError('Nhập đáp án tham khảo cho câu trả lời ngắn.'); return;
      }
    }
    setSaving(true); setError('');
    try {
      await onSaveQuestion(payload, form.imageFile);
      setEditing(null);
    } catch (saveError) {
      setError(saveError.message || 'Không thể lưu câu hỏi. Kiểm tra Firebase Storage/Firestore.');
    } finally { setSaving(false); }
  }

  async function archive(question) {
    setError('');
    try { await onArchiveQuestion(question); }
    catch (archiveError) { setError(archiveError.message || 'Không thể ẩn câu hỏi.'); }
  }

  return <section className="question-admin">
    <div className="admin-table-head"><div><span className="eyebrow section-eyebrow">NGÂN HÀNG TÍCH HỢP</span><h3>{questions.length} câu hỏi</h3><p>Sửa câu mặc định hoặc thêm câu mới; thay đổi sẽ cập nhật trực tiếp khi Firestore đang kết nối.</p></div><button className="primary-button" onClick={() => { setError(''); setEditing(newQuestion()); }}><Plus size={16} /> Thêm câu hỏi</button></div>
    {cloudError && <div className="admin-cloud-warning">{cloudError} Có thể xem dữ liệu mặc định, nhưng cần Firebase/Firestore để lưu thay đổi cho mọi thiết bị.</div>}
    {error && !editing && <div className="admin-cloud-error">{error}</div>}
    <div className="question-admin-toolbar"><label className="question-admin-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm nội dung hoặc chuyên đề…" /></label><select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="all">Tất cả môn</option>{Object.entries(subjectNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div>
    <div className="question-admin-list">{filtered.map((question) => {
      const hasOverride = overrideMap.has(question.id);
      return <article className="question-admin-row" key={question.id}>
        <div className="question-admin-row-meta"><span>{subjectNames[question.subject] || question.subject}</span><span>{typeNames[question.type] || question.type}</span><span>{question.topic || 'Chưa phân loại'}</span>{hasOverride && <b>ĐÃ CHỈNH SỬA</b>}</div>
        <p><strong>Câu {question.number || '—'}.</strong> {promptText(question.prompt).slice(0, 260)}</p>
        <div className="question-admin-answer">{question.type === 'mcq' ? `Đáp án: ${question.options?.[question.answer] || '—'}` : question.type === 'truefalse' ? `${question.statements?.length || 0} nhận định` : `Đáp án mẫu: ${promptText(question.sampleAnswer || question.explanation).slice(0, 180)}`}</div>
        <div className="question-admin-actions"><button className="row-action" onClick={() => { setError(''); setEditing(toForm(question)); }} title="Sửa câu hỏi"><Pencil size={15} /> Sửa</button><button className="row-action danger" onClick={() => archive(question)} title="Ẩn câu hỏi khỏi kho"><Archive size={15} /> Ẩn</button></div>
      </article>;
    })}</div>
    {editing && <QuestionEditor question={editing} saving={saving} error={error} onClose={() => !saving && setEditing(null)} onSave={save} />}
  </section>;
}

function QuestionEditor({ question, saving, error, onClose, onSave }) {
  const [form, setForm] = useState(() => ({ ...question, options: [...(question.options || [])], statements: [...(question.statements || [])], items: [...(question.items || [])] }));
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const isNew = !form.id;
  return <div className="modal-backdrop question-editor-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <form className="form-modal question-editor modal-card" onSubmit={(event) => { event.preventDefault(); onSave(form); }}>
      <div className="modal-heading"><div><span className="eyebrow">NGÂN HÀNG CÂU HỎI</span><h2>{isNew ? 'Thêm câu hỏi' : 'Chỉnh sửa câu hỏi'}</h2></div><button type="button" className="modal-close" onClick={onClose} aria-label="Đóng"><X size={19} /></button></div>
      <div className="form-row"><label>Môn học<select value={form.subject} onChange={(event) => set('subject', event.target.value)}>{Object.entries(subjectNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label><label>Loại câu<select value={form.type} onChange={(event) => set('type', event.target.value)}><option value="mcq">Trắc nghiệm</option><option value="truefalse">Đúng – Sai</option><option value="short">Trả lời ngắn</option></select></label></div>
      <div className="form-row"><label>Chuyên đề<input required value={form.topic} onChange={(event) => set('topic', event.target.value)} placeholder="Ví dụ: Bài 1 · Khái quát" /></label><label>Số câu<input type="number" min="1" value={form.number} onChange={(event) => set('number', event.target.value)} /></label></div>
      <label>Nội dung câu hỏi<textarea required rows="4" value={form.prompt} onChange={(event) => set('prompt', event.target.value)} placeholder="Nhập đề bài…" /></label>
      <label className="form-check"><input type="checkbox" checked={form.rawHtml} onChange={(event) => set('rawHtml', event.target.checked)} /> Nội dung có định dạng HTML (chỉ dùng nội dung đáng tin cậy)</label>
      {form.type === 'mcq' && <fieldset className="question-editor-fieldset"><legend>Các lựa chọn</legend>{form.options.map((option, index) => <label key={index}>Lựa chọn {String.fromCharCode(65 + index)}<textarea rows="2" value={option} onChange={(event) => set('options', form.options.map((value, i) => i === index ? event.target.value : value))} /></label>)}<div className="form-row"><button type="button" className="cancel-button" onClick={() => set('options', [...form.options, ''])}>+ Thêm lựa chọn</button><label>Đáp án đúng<select value={form.answer} onChange={(event) => set('answer', Number(event.target.value))}>{form.options.map((_, index) => <option key={index} value={index}>{String.fromCharCode(65 + index)}</option>)}</select></label></div></fieldset>}
      {form.type === 'truefalse' && <fieldset className="question-editor-fieldset"><legend>Nhận định</legend>{form.statements.map((statement, index) => <div className="question-statement-editor" key={index}><label>Nhận định {String.fromCharCode(97 + index)}<textarea rows="2" value={statement.text || ''} onChange={(event) => set('statements', form.statements.map((item, i) => i === index ? { ...item, text: event.target.value } : item))} /></label><div className="form-row"><label>Đáp án<select value={String(Boolean(statement.answer))} onChange={(event) => set('statements', form.statements.map((item, i) => i === index ? { ...item, answer: event.target.value === 'true' } : item))}><option value="true">Đúng</option><option value="false">Sai</option></select></label><button type="button" className="row-action danger" onClick={() => set('statements', form.statements.filter((_, i) => i !== index))}>Xóa nhận định</button></div><label>Giải thích<textarea rows="2" value={statement.explanation || ''} onChange={(event) => set('statements', form.statements.map((item, i) => i === index ? { ...item, explanation: event.target.value } : item))} /></label></div>)}<button type="button" className="cancel-button" onClick={() => set('statements', [...form.statements, { label: String.fromCharCode(97 + form.statements.length), text: '', answer: true, explanation: '' }])}>+ Thêm nhận định</button></fieldset>}
      {form.type === 'short' && <fieldset className="question-editor-fieldset"><legend>Đáp án câu trả lời ngắn</legend><label>Đáp án tham khảo<textarea rows="3" value={form.sampleAnswer || ''} onChange={(event) => set('sampleAnswer', event.target.value)} placeholder="Viết đáp án để người học tự đối chiếu…" /></label>{form.items.length > 0 && <><label>Danh sách ý (mỗi dòng là một ý)<textarea rows="4" value={form.items.map((item) => item.text).join('\n')} onChange={(event) => set('items', event.target.value.split('\n').map((text, index) => ({ ...(form.items[index] || {}), text, isTarget: form.items[index]?.isTarget ?? true, note: form.items[index]?.note || '' })))} /></label><div className="form-row"><label>Số ý đúng<input type="number" min="0" value={form.answer ?? 0} onChange={(event) => set('answer', event.target.value)} /></label><label>Tối đa lựa chọn<input type="number" min="0" value={form.maxChoices ?? form.items.length} onChange={(event) => set('maxChoices', event.target.value)} /></label></div></>}</fieldset>}
      <fieldset className="question-editor-fieldset"><legend>Hình minh họa</legend>{form.imageUrl && !form.clearImage && <img className="question-image-preview" src={form.imageUrl} alt="Ảnh minh họa câu hỏi" />}<label className="image-picker"><ImagePlus size={17} /> Chọn ảnh từ thiết bị<input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) { set('imageFile', file); set('clearImage', false); } }} /></label><small>Ảnh tối đa 5 MB. Cần bật Firebase Storage để tải ảnh lên cho mọi người xem.</small>{form.imageFile && <span className="selected-image-name">{form.imageFile.name}</span>}{(form.imageUrl || form.figure) && <button type="button" className="text-link" onClick={() => { set('imageUrl', ''); set('figure', null); set('imageFile', null); set('clearImage', true); }}>Gỡ hình minh họa</button>}</fieldset>
      <label>Giải thích chung<textarea rows="4" value={form.explanation || ''} onChange={(event) => set('explanation', event.target.value)} placeholder="Giải thích vì sao đáp án đúng…" /></label>
      {error && <div className="auth-error">{error}</div>}
      <div className="form-actions"><button type="button" className="cancel-button" onClick={onClose} disabled={saving}>Hủy</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Đang lưu…' : <><Check size={15} /> Lưu câu hỏi</>}</button></div>
    </form>
  </div>;
}
