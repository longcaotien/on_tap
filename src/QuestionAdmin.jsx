import { useEffect, useMemo, useState } from 'react';
import {
  Archive, BookOpen, Check, CheckCircle2, ChevronDown, CircleHelp, Eye, EyeOff,
  FileQuestion, ImagePlus, Info, Pencil, Plus, Search, ShieldCheck, Trash2, Upload, X,
} from 'lucide-react';
import bank from './data/questionBank.json';
import { useConfirm } from './ui/confirm.jsx';
import { ModalPortal } from './components/ui/ModalPortal.jsx';

const PAGE_SIZE = 40;
const subjectNames = { biology: 'Sinh học', physics: 'Vật lý', physicsExtra: 'Vật lý làm thêm', chemistry: 'Hóa học', informatics: 'Tin học' };
const typeNames = { mcq: 'Trắc nghiệm', truefalse: 'Đúng / Sai', short: 'Trả lời ngắn' };
const subjectColors = { biology: 'sage', physics: 'blue', physicsExtra: 'teal', chemistry: 'coral', informatics: 'violet' };
const emptyQuestion = () => ({
  id: '', subject: 'biology', type: 'mcq', topic: '', topicKey: '', number: 1, prompt: '',
  options: ['', ''], answer: 0, statements: [], items: [], sampleAnswer: '', maxChoices: 0,
  explanation: '', rawHtml: false, deleted: false, figure: null, imageUrl: '', imageFile: null, clearImage: false,
});

function toForm(question) {
  const base = emptyQuestion();
  return {
    ...base,
    ...question,
    options: Array.isArray(question.options) ? [...question.options] : base.options,
    statements: Array.isArray(question.statements) ? question.statements.map((item) => ({ ...item })) : [],
    items: Array.isArray(question.items) ? question.items.map((item) => ({ ...item })) : [],
    imageUrl: question.figure?.kind === 'image' ? question.figure.url || '' : '',
    imageFile: null,
    clearImage: false,
  };
}

function plain(value = '') {
  return String(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function initials(index) {
  return String.fromCharCode(65 + index);
}

function answerSummary(question) {
  if (question.type === 'mcq') return question.options?.[question.answer] || 'Chưa thiết lập đáp án';
  if (question.type === 'truefalse') return `${question.statements?.filter((statement) => statement.answer).length || 0}/${question.statements?.length || 0} nhận định đúng`;
  return question.sampleAnswer || (question.items?.length ? `${question.answer ?? 0} ý đúng` : 'Chưa thiết lập đáp án');
}

export default function QuestionAdminPage({ overrides = [], onSaveQuestion, onArchiveQuestion, onRestoreQuestion, cloudError = '' }) {
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [error, setError] = useState('');
  const [cardErrors, setCardErrors] = useState({});
  const [optimistic, setOptimistic] = useState({});
  const confirm = useConfirm();

  const overrideMap = useMemo(() => new Map(overrides.map((question) => [question.id, question])), [overrides]);
  const questions = useMemo(() => {
    const merged = new Map(bank.questions.map((question) => [question.id, { ...question, deleted: false }]));
    for (const override of overrides) {
      const base = merged.get(override.id);
      merged.set(override.id, { ...(base || {}), ...override, deleted: Boolean(override.deleted) });
    }
    return [...merged.values()].map((question) => {
      const plainPrompt = plain(question.prompt);
      return {
        ...question,
        plainPrompt,
        searchIndex: `${question.topic || ''} ${plainPrompt} ${question.id}`.toLowerCase(),
      };
    });
  }, [overrides]);

  useEffect(() => {
    setOptimistic((current) => {
      const entries = Object.entries(current);
      if (!entries.length) return current;
      const next = {};
      let changed = false;
      for (const [id, value] of entries) {
        if (overrideMap.get(id)?.deleted === value) changed = true;
        else next[id] = value;
      }
      return changed ? next : current;
    });
  }, [overrideMap]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [subjectFilter, typeFilter, statusFilter, search]);

  const liveQuestions = useMemo(() => {
    if (!Object.keys(optimistic).length) return questions;
    return questions.map((question) => (
      optimistic[question.id] === undefined ? question : { ...question, deleted: optimistic[question.id] }
    ));
  }, [questions, optimistic]);

  const closedCount = useMemo(() => liveQuestions.filter((question) => question.deleted).length, [liveQuestions]);
  const activeCount = liveQuestions.length - closedCount;
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return liveQuestions.filter((question) => {
      const matchesSubject = subjectFilter === 'all' || question.subject === subjectFilter;
      const matchesType = typeFilter === 'all' || question.type === typeFilter;
      const matchesStatus = statusFilter === 'all' || (statusFilter === 'closed' ? question.deleted : !question.deleted);
      const matchesText = !needle || question.searchIndex.includes(needle);
      return matchesSubject && matchesType && matchesStatus && matchesText;
    });
  }, [liveQuestions, subjectFilter, typeFilter, statusFilter, search]);

  const shown = filtered.slice(0, visibleCount);
  const remaining = filtered.length - shown.length;

  function setCardError(id, message) {
    setCardErrors((current) => ({ ...current, [id]: message || '' }));
  }

  async function save(form) {
    const prompt = form.prompt.trim();
    if (!prompt) { setError('Nhập nội dung câu hỏi trước khi lưu.'); return; }
    const payload = {
      id: form.id || `custom-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
      subject: form.subject,
      type: form.type,
      topic: form.topic.trim() || 'Chưa phân loại',
      topicKey: form.topicKey.trim() || form.topic.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      number: Math.max(1, Number(form.number) || 1),
      prompt,
      explanation: form.explanation.trim(),
      rawHtml: Boolean(form.rawHtml),
      deleted: Boolean(form.deleted),
      figure: form.clearImage ? null : form.figure || null,
    };
    if (form.type === 'mcq') {
      const options = form.options.map((option) => option.trim());
      while (options.length && !options.at(-1)) options.pop();
      if (options.length < 2 || options.some((option) => !option)) {
        setError('Mỗi lựa chọn cần có nội dung; câu trắc nghiệm cần ít nhất hai lựa chọn.');
        return;
      }
      const answer = Number(form.answer);
      if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) {
        setError('Chọn đáp án đúng trong các lựa chọn.');
        return;
      }
      payload.options = options;
      payload.answer = answer;
    } else if (form.type === 'truefalse') {
      payload.statements = form.statements
        .filter((statement) => statement.text.trim())
        .map((statement, index) => ({
          ...statement,
          label: statement.label || String.fromCharCode(97 + index),
          text: statement.text.trim(),
          explanation: String(statement.explanation || '').trim(),
          answer: Boolean(statement.answer),
        }));
      if (!payload.statements.length) {
        setError('Thêm ít nhất một nhận định và chọn đáp án Đúng/Sai.');
        return;
      }
    } else {
      payload.sampleAnswer = form.sampleAnswer.trim();
      if (form.items.length) {
        payload.items = form.items
          .filter((item) => item.text.trim())
          .map((item) => ({ text: item.text.trim(), isTarget: item.isTarget !== false, note: String(item.note || '').trim() }));
        payload.answer = Math.max(0, Number(form.answer) || 0);
        payload.maxChoices = Math.max(0, Number(form.maxChoices) || payload.items.length);
        if (!payload.items.length) {
          setError('Danh sách ý đang trống; thêm ít nhất một ý hoặc tắt chế độ chấm theo số ý.');
          return;
        }
      } else if (!payload.sampleAnswer) {
        setError('Nhập đáp án tham khảo để người học có thể đối chiếu.');
        return;
      }
    }

    setSaving(true);
    setError('');
    try {
      await onSaveQuestion(payload, form.imageFile);
      if (form.id) setCardError(form.id, '');
      setEditing(null);
    } catch (saveError) {
      setError(saveError.message || 'Không thể lưu. Kiểm tra kết nối và quyền Firebase.');
    } finally {
      setSaving(false);
    }
  }

  async function archive(question) {
    if (togglingId) return;
    const confirmed = await confirm({
      title: 'Tạm đóng câu hỏi?',
      message: `“${question.plainPrompt.slice(0, 140)}…” sẽ bị ẩn hoàn toàn khỏi website cho tới khi bạn bật lại.`,
      confirmLabel: 'Tạm đóng',
      tone: 'danger',
    });
    if (!confirmed) return;
    setError('');
    setCardError(question.id, '');
    setTogglingId(question.id);
    try {
      if (onArchiveQuestion) await onArchiveQuestion(question);
      else await onSaveQuestion({ ...question, deleted: true });
      setOptimistic((current) => ({ ...current, [question.id]: true }));
    } catch (archiveError) {
      const message = archiveError?.message || 'Không thể tạm đóng câu hỏi.';
      setError(message);
      setCardError(question.id, message);
    } finally {
      setTogglingId('');
    }
  }

  async function restore(question) {
    if (togglingId) return;
    setError('');
    setCardError(question.id, '');
    setTogglingId(question.id);
    try {
      if (onRestoreQuestion) await onRestoreQuestion(question);
      else await onSaveQuestion({ ...question, deleted: false });
      setOptimistic((current) => ({ ...current, [question.id]: false }));
    } catch (restoreError) {
      const message = restoreError?.message || 'Không thể bật lại câu hỏi.';
      setError(message);
      setCardError(question.id, message);
    } finally {
      setTogglingId('');
    }
  }

  return (
    <section className="question-admin-v2">
      <header className="qa-hero">
        <div>
          <span className="qa-kicker"><BookOpen size={13} /> NGÂN HÀNG HỌC TẬP</span>
          <h2>Câu hỏi & đáp án</h2>
          <p>Câu tạm đóng sẽ bị ẩn khỏi người học cho tới khi bạn bật lại tại đây.</p>
        </div>
        <button className="qa-primary" onClick={() => { setError(''); setEditing(emptyQuestion()); }}>
          <Plus size={17} /> Tạo câu hỏi
        </button>
      </header>

      <div className="qa-stat-grid">
        <div className="qa-stat"><span>ĐANG HIỂN THỊ</span><b>{activeCount}</b><small>người học đang thấy</small></div>
        <div className="qa-stat"><span>TẠM ĐÓNG</span><b>{closedCount}</b><small>ẩn trên website</small></div>
        <div className="qa-stat"><span>ĐÃ TÙY CHỈNH</span><b>{[...overrideMap.values()].filter((item) => !item.deleted).length}</b><small>thay đổi trên Firestore</small></div>
        <div className="qa-sync-card">
          <ShieldCheck size={20} />
          <div>
            <b>{cloudError ? 'Cần kiểm tra kết nối' : 'Nội dung đồng bộ'}</b>
            <small>{cloudError || 'Câu hỏi đã lưu sẽ được áp dụng trên mọi thiết bị.'}</small>
          </div>
        </div>
      </div>

      {(error || cloudError) && (
        <div className={`qa-alert ${error ? 'danger' : 'warning'}`}>
          <CircleHelp size={18} />
          <div>
            <b>{error ? 'Chưa hoàn tất thao tác' : 'Chưa đọc được dữ liệu đồng bộ'}</b>
            <p>{error || cloudError}</p>
          </div>
        </div>
      )}

      <div className="qa-toolbar">
        <label className="qa-search">
          <Search size={17} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm câu hỏi, chuyên đề hoặc mã…" />
        </label>
        <label className="qa-filter">
          <span>TRẠNG THÁI</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">Tất cả ({liveQuestions.length})</option>
            <option value="active">Đang mở ({activeCount})</option>
            <option value="closed">Tạm đóng ({closedCount})</option>
          </select>
          <ChevronDown size={14} />
        </label>
        <label className="qa-filter">
          <span>MÔN</span>
          <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}>
            <option value="all">Tất cả môn</option>
            {Object.entries(subjectNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
          <ChevronDown size={14} />
        </label>
        <label className="qa-filter">
          <span>DẠNG CÂU</span>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">Tất cả dạng</option>
            {Object.entries(typeNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>

      <div className="qa-list-heading">
        <div>
          <span className="qa-kicker">DANH SÁCH CÂU HỎI</span>
          <h3>{filtered.length} kết quả</h3>
        </div>
        <span>Hiển thị {shown.length}/{filtered.length}</span>
      </div>

      {shown.length ? (
        <>
          <div className="qa-question-list">
            {shown.map((question) => {
              const edited = overrideMap.has(question.id);
              const isClosed = Boolean(question.deleted);
              return (
                <article className={`qa-question-card ${isClosed ? 'is-closed' : ''}`} key={question.id}>
                  <div className={`qa-subject-mark ${isClosed ? 'gray' : (subjectColors[question.subject] || 'blue')}`}>
                    <FileQuestion size={19} />
                  </div>
                  <div className="qa-question-content">
                    <div className="qa-meta">
                      <span>{subjectNames[question.subject] || question.subject}</span>
                      <i>·</i>
                      <span>{typeNames[question.type] || question.type}</span>
                      <i>·</i>
                      <span>{question.topic || 'Chưa phân loại'}</span>
                      {isClosed ? <b className="qa-closed-tag"><EyeOff size={11} /> TẠM ĐÓNG</b> : edited && <b className="qa-edited-tag"><Check size={11} /> ĐÃ SỬA</b>}
                    </div>
                    <h4>
                      <span>Câu {question.number || '—'}.</span> {question.plainPrompt.slice(0, 240)}{question.plainPrompt.length > 240 ? '…' : ''}
                    </h4>
                    <div className="qa-answer">
                      <CheckCircle2 size={14} />
                      <span><b>Đáp án:</b> {plain(answerSummary(question)).slice(0, 180)}</span>
                    </div>
                    {cardErrors[question.id] && (
                      <p className="qa-card-error" role="alert"><CircleHelp size={13} /><span>{cardErrors[question.id]}</span></p>
                    )}
                  </div>
                  <div className="qa-card-actions">
                    <button type="button" className="qa-edit-button" onClick={() => { setError(''); setEditing(toForm(question)); }}>
                      <Pencil size={13} /><span>Sửa đáp án</span>
                    </button>
                    {isClosed ? (
                      <button type="button" className="qa-restore-button" disabled={togglingId === question.id} onClick={() => restore(question)}>
                        <Eye size={14} /><span>{togglingId === question.id ? 'Đang bật…' : 'Bật lại'}</span>
                      </button>
                    ) : (
                      <button type="button" className="qa-close-button" disabled={togglingId === question.id} onClick={() => archive(question)}>
                        <Archive size={14} /><span>{togglingId === question.id ? 'Đang đóng…' : 'Tạm đóng'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          {remaining > 0 && (
            <div className="qa-load-more">
              <button type="button" className="outline-button" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>
                Xem thêm {Math.min(PAGE_SIZE, remaining)} câu (còn {remaining})
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="qa-empty">
          <Search size={24} />
          <h3>Không có kết quả phù hợp</h3>
          <p>Thử đổi từ khóa hoặc bộ lọc môn học.</p>
        </div>
      )}

      {editing && (
        <QuestionEditor
          question={editing}
          saving={saving}
          error={error}
          onClose={() => !saving && setEditing(null)}
          onSave={save}
        />
      )}
    </section>
  );
}

function QuestionEditor({ question, saving, error, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    ...question,
    options: [...(question.options || [])],
    statements: [...(question.statements || [])],
    items: [...(question.items || [])],
  }));
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateOption = (index, value) => setForm((current) => ({
    ...current,
    options: current.options.map((option, i) => (i === index ? value : option)),
  }));
  const isNew = !form.id;
  const correctAnswer = form.type === 'mcq'
    ? form.options[Number(form.answer)] || 'Chưa chọn'
    : form.type === 'truefalse'
      ? `${form.statements.filter((item) => item.answer).length} nhận định đúng`
      : form.sampleAnswer || (form.items.length ? `${form.answer || 0} ý đúng` : 'Chưa nhập');

  return (
    <ModalPortal onClose={onClose}>
      <div className="qa-editor-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
        <form className="qa-editor" role="dialog" aria-modal="true" onSubmit={(event) => { event.preventDefault(); onSave(form); }}>
          <header className="qa-editor-header">
            <div className="qa-editor-heading">
              <span className="qa-kicker"><FileQuestion size={13} /> BIÊN TẬP NỘI DUNG</span>
              <h2>{isNew ? 'Tạo câu hỏi mới' : 'Chỉnh sửa câu hỏi'}</h2>
              <p>{isNew ? 'Điền nội dung và đáp án để thêm câu vào ngân hàng.' : `Mã câu: ${form.id}`}</p>
            </div>
            <button type="button" className="qa-close" onClick={onClose} aria-label="Đóng" disabled={saving}><X size={19} /></button>
          </header>

          <div className="qa-editor-body">
            <div className="qa-editor-main">
              <section className="qa-editor-section">
                <div className="qa-section-title">
                  <span className="qa-section-number">01</span>
                  <div><h3>Thông tin câu hỏi</h3><p>Phân loại để học sinh dễ tìm và ôn tập.</p></div>
                </div>
                <div className="qa-fields-two">
                  <label className="qa-field">Môn học
                    <select value={form.subject} onChange={(event) => update('subject', event.target.value)}>
                      {Object.entries(subjectNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                  </label>
                  <label className="qa-field">Dạng câu hỏi
                    <select value={form.type} onChange={(event) => update('type', event.target.value)}>
                      {Object.entries(typeNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                  </label>
                  <label className="qa-field">Chuyên đề
                    <input value={form.topic} onChange={(event) => update('topic', event.target.value)} placeholder="Ví dụ: Di truyền học" />
                  </label>
                  <label className="qa-field">Số thứ tự
                    <input type="number" min="1" value={form.number} onChange={(event) => update('number', event.target.value)} />
                  </label>
                </div>
                <label className="qa-field qa-prompt-field">Nội dung câu hỏi
                  <textarea required rows="5" value={form.prompt} onChange={(event) => update('prompt', event.target.value)} placeholder="Viết câu hỏi rõ ràng, đầy đủ dữ kiện…" />
                  <small>Có thể xuống dòng và dùng ký hiệu LaTeX ($...$).</small>
                </label>
              </section>

              <section className="qa-editor-section">
                <div className="qa-section-title">
                  <span className="qa-section-number">02</span>
                  <div>
                    <h3>Đáp án</h3>
                    <p>{form.type === 'mcq' ? 'Chọn phương án đúng để chấm tự động.' : form.type === 'truefalse' ? 'Thêm từng nhận định và đánh dấu Đúng/Sai.' : 'Nhập đáp án tham khảo.'}</p>
                  </div>
                </div>

                {form.type === 'mcq' && (
                  <div className="qa-options-editor">
                    {form.options.map((option, index) => (
                      <div className={`qa-option-row ${Number(form.answer) === index ? 'selected' : ''}`} key={index}>
                        <button type="button" className="qa-option-correct" onClick={() => update('answer', index)} aria-label={`Chọn ${initials(index)} là đáp án đúng`}>
                          {Number(form.answer) === index ? <Check size={15} /> : initials(index)}
                        </button>
                        <textarea rows="2" value={option} onChange={(event) => updateOption(index, event.target.value)} placeholder={`Nhập lựa chọn ${initials(index)}…`} />
                        <button
                          type="button"
                          className="qa-remove"
                          disabled={form.options.length <= 2}
                          onClick={() => setForm((current) => ({
                            ...current,
                            options: current.options.filter((_, i) => i !== index),
                            answer: Number(current.answer) === index ? 0 : Number(current.answer) > index ? Number(current.answer) - 1 : Number(current.answer),
                          }))}
                          aria-label="Xóa lựa chọn"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                    <button type="button" className="qa-add-row" onClick={() => update('options', [...form.options, ''])}>
                      <Plus size={15} /> Thêm lựa chọn
                    </button>
                  </div>
                )}

                {form.type === 'truefalse' && (
                  <div className="qa-statements-editor">
                    {form.statements.map((statement, index) => (
                      <article className="qa-statement-row" key={index}>
                        <div className="qa-statement-head">
                          <span>NHẬN ĐỊNH {String.fromCharCode(65 + index)}</span>
                          <button type="button" className="qa-remove-text" onClick={() => update('statements', form.statements.filter((_, i) => i !== index))}>
                            <Trash2 size={13} /> Xóa
                          </button>
                        </div>
                        <textarea rows="3" value={statement.text || ''} onChange={(event) => update('statements', form.statements.map((item, i) => (i === index ? { ...item, text: event.target.value } : item)))} placeholder="Nhập nội dung nhận định…" />
                        <div className="qa-binary-choice">
                          <span>Đáp án</span>
                          <button type="button" className={statement.answer ? 'active true' : ''} onClick={() => update('statements', form.statements.map((item, i) => (i === index ? { ...item, answer: true } : item)))}>Đúng</button>
                          <button type="button" className={!statement.answer ? 'active false' : ''} onClick={() => update('statements', form.statements.map((item, i) => (i === index ? { ...item, answer: false } : item)))}>Sai</button>
                        </div>
                        <label className="qa-field">Giải thích nhận định
                          <textarea rows="2" value={statement.explanation || ''} onChange={(event) => update('statements', form.statements.map((item, i) => (i === index ? { ...item, explanation: event.target.value } : item)))} placeholder="Không bắt buộc" />
                        </label>
                      </article>
                    ))}
                    <button type="button" className="qa-add-row" onClick={() => update('statements', [...form.statements, { label: String.fromCharCode(97 + form.statements.length), text: '', answer: true, explanation: '' }])}>
                      <Plus size={15} /> Thêm nhận định
                    </button>
                  </div>
                )}

                {form.type === 'short' && (
                  <div className="qa-short-editor" style={{ display: 'grid', gap: 12 }}>
                    <label className="qa-field">Đáp án tham khảo
                      <textarea rows="4" value={form.sampleAnswer || ''} onChange={(event) => update('sampleAnswer', event.target.value)} placeholder="Viết lời giải / đáp án đầy đủ…" />
                    </label>
                    <div className="qa-items-title">
                      <div><b>Chấm theo số ý (không bắt buộc)</b><small>Dùng khi câu trả lời quy đổi thành số ý đúng.</small></div>
                      <button type="button" className="qa-toggle" aria-pressed={form.items.length > 0} onClick={() => update('items', form.items.length ? [] : [{ text: '', isTarget: true, note: '' }])}><span /></button>
                    </div>
                    {form.items.length > 0 && (
                      <>
                        <div className="qa-items-list">
                          {form.items.map((item, index) => (
                            <div className="qa-item-row" key={index}>
                              <span>{index + 1}</span>
                              <input value={item.text} onChange={(event) => update('items', form.items.map((entry, i) => (i === index ? { ...entry, text: event.target.value } : entry)))} placeholder="Nội dung ý…" />
                              <button type="button" className={`qa-target-toggle ${item.isTarget !== false ? 'on' : ''}`} onClick={() => update('items', form.items.map((entry, i) => (i === index ? { ...entry, isTarget: entry.isTarget === false } : entry)))}>
                                {item.isTarget !== false ? 'Đúng' : 'Nhiễu'}
                              </button>
                              <button type="button" className="qa-remove" onClick={() => update('items', form.items.filter((_, i) => i !== index))} aria-label="Xóa ý"><X size={15} /></button>
                            </div>
                          ))}
                        </div>
                        <button type="button" className="qa-add-row" onClick={() => update('items', [...form.items, { text: '', isTarget: true, note: '' }])}>
                          <Plus size={15} /> Thêm ý
                        </button>
                        <div className="qa-fields-two">
                          <label className="qa-field">Số ý đúng<input type="number" min="0" value={form.answer ?? 0} onChange={(event) => update('answer', event.target.value)} /></label>
                          <label className="qa-field">Tối đa đáp án<input type="number" min="0" value={form.maxChoices ?? form.items.length} onChange={(event) => update('maxChoices', event.target.value)} /></label>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </section>

              <section className="qa-editor-section">
                <div className="qa-section-title">
                  <span className="qa-section-number">03</span>
                  <div><h3>Giải thích chung</h3><p>Giúp người học hiểu vì sao đáp án đúng.</p></div>
                </div>
                <label className="qa-field">Lời giải
                  <textarea rows="4" value={form.explanation || ''} onChange={(event) => update('explanation', event.target.value)} placeholder="Nhập giải thích, công thức hoặc kiến thức liên quan…" />
                </label>
              </section>

              <section className="qa-editor-section">
                <div className="qa-section-title">
                  <span className="qa-section-number">04</span>
                  <div><h3>Hình minh họa</h3><p>Ảnh hiển thị cùng câu hỏi; tối đa 5 MB.</p></div>
                </div>
                <ImagePicker form={form} onChange={update} />
              </section>

              <div className="qa-items-title">
                <div>
                  <b>Hiển thị trên website</b>
                  <small>{form.deleted ? 'Đang tạm đóng — học sinh không nhìn thấy câu này.' : 'Đang mở — hiển thị bình thường trong khu vực Luyện tập.'}</small>
                </div>
                <button type="button" className="qa-toggle" aria-pressed={!form.deleted} onClick={() => update('deleted', !form.deleted)}><span /></button>
              </div>

              <details className="qa-advanced">
                <summary><Info size={15} /> Tùy chọn nâng cao: nội dung HTML</summary>
                <label><input type="checkbox" checked={form.rawHtml} onChange={(event) => update('rawHtml', event.target.checked)} /> Render prompt/đáp án như HTML tin cậy</label>
                <p>Chỉ bật với nội dung do quản trị viên kiểm soát.</p>
              </details>

              {error && <div className="qa-alert danger"><CircleHelp size={17} /><div><b>Không lưu được câu hỏi</b><p>{error}</p></div></div>}
            </div>

            <aside className="qa-preview">
              <div className="qa-preview-card">
                <span className="qa-kicker"><Info size={12} /> XEM TRƯỚC</span>
                <span className={`qa-preview-subject ${subjectColors[form.subject] || 'blue'}`}>{subjectNames[form.subject]} · {typeNames[form.type]}</span>
                <h3>{plain(form.prompt) || 'Nội dung câu hỏi sẽ hiện ở đây'}</h3>
                <div className="qa-preview-answer">
                  <CheckCircle2 size={16} />
                  <div><small>ĐÁP ÁN THAM KHẢO</small><b>{plain(correctAnswer) || 'Chưa nhập đáp án'}</b></div>
                </div>
                {form.figure?.kind === 'image' && <img src={form.figure.url} alt="Hình minh họa câu hỏi" />}
              </div>
              <div className="qa-preview-tip">
                <ShieldCheck size={16} />
                <p>Kiểm tra kỹ đáp án và lời giải trước khi lưu. Nội dung sẽ đồng bộ khi Firestore kết nối.</p>
              </div>
            </aside>
          </div>

          <footer className="qa-editor-footer">
            <div><span className="qa-save-indicator"><i />{saving ? 'Đang lưu lên hệ thống…' : 'Thay đổi chưa được lưu'}</span></div>
            <div>
              <button type="button" className="qa-cancel" onClick={onClose} disabled={saving}>Hủy</button>
              <button type="submit" className="qa-save" disabled={saving}>
                {saving ? <><span className="qa-spinner" /> Đang lưu…</> : <><Check size={16} /> Lưu câu hỏi</>}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </ModalPortal>
  );
}

function ImagePicker({ form, onChange }) {
  const [preview, setPreview] = useState(form.imageUrl || '');
  useEffect(() => {
    if (!form.imageFile) { setPreview(form.clearImage ? '' : form.imageUrl || ''); return undefined; }
    const url = URL.createObjectURL(form.imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [form.imageFile, form.imageUrl, form.clearImage]);

  return (
    <div className={`qa-image-picker ${preview ? 'has-image' : ''}`}>
      {preview ? (
        <div className="qa-image-preview">
          <img src={preview} alt="Xem trước ảnh minh họa" />
          <button type="button" onClick={() => { onChange('figure', null); onChange('imageUrl', ''); onChange('imageFile', null); onChange('clearImage', true); }}>
            <Trash2 size={14} /> Gỡ ảnh
          </button>
        </div>
      ) : (
        <label className="qa-image-empty">
          <Upload size={22} />
          <b>Chọn ảnh minh họa</b>
          <span>PNG, JPG hoặc WEBP · tối đa 5 MB</span>
          <input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) { onChange('imageFile', file); onChange('clearImage', false); } }} />
        </label>
      )}
      {preview && (
        <label className="qa-image-replace">
          <ImagePlus size={14} /> Đổi ảnh
          <input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) { onChange('imageFile', file); onChange('clearImage', false); } }} />
        </label>
      )}
    </div>
  );
}
