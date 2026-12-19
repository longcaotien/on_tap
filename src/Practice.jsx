import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ExternalLink, Filter, Flag, ListChecks, LockKeyhole, Shuffle, Sparkles, X } from 'lucide-react';
import katex from 'katex';
import 'katex/contrib/mhchem';
import 'katex/dist/katex.min.css';
import { Figure as ChemFigure } from './integrated/ChemFigures.tsx';
import { PhysicsFigure } from './integrated/PhysicsFigures.tsx';

const subjectMeta = {
  biology: { name: 'Sinh học', color: 'sage', url: 'https://longcaotien.github.io/on_tap_sinh_hoc/' },
  physics: { name: 'Vật lý', color: 'blue', url: 'https://longcaotien.github.io/on_tn_ly/' },
  chemistry: { name: 'Hóa học', color: 'coral', url: 'https://longcaotien.github.io/on_tap_hh/' },
};
const typeNames = { all: 'Tất cả', mcq: 'Trắc nghiệm', truefalse: 'Đúng – Sai', short: 'Trả lời ngắn' };
const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

function tex(source, display = false, chem = false) {
  try { return katex.renderToString(chem ? `\\ce{${source}}` : source, { throwOnError: false, displayMode: display, strict: false, output: 'html' }); }
  catch { return source; }
}
function RichText({ value = '', raw = false, className = '' }) {
  if (raw) return <div className={`question-rich-html ${className}`} dangerouslySetInnerHTML={{ __html: value }} />;
  const parts = value.split(/(\{\{[^}]+?\}\}|\$\$[\s\S]+?\$\$|\$[^$]+?\$|\*\*[^*]+?\*\*|\n)/g);
  return <span className={className}>{parts.map((part, index) => {
    if (!part) return null;
    if (part === '\n') return <br key={index} />;
    if (part.startsWith('{{')) return <span key={index} dangerouslySetInnerHTML={{ __html: tex(part.slice(2, -2), false, true) }} />;
    if (part.startsWith('$$')) return <span className="math-block" key={index} dangerouslySetInnerHTML={{ __html: tex(part.slice(2, -2), true) }} />;
    if (part.startsWith('$')) return <span key={index} dangerouslySetInnerHTML={{ __html: tex(part.slice(1, -1)) }} />;
    if (part.startsWith('**')) return <strong key={index}><RichText value={part.slice(2, -2)} /></strong>;
    return <span key={index}>{part}</span>;
  })}</span>;
}

function QuestionFigure({ figure }) {
  if (!figure) return null;
  if (figure.kind === 'image' && figure.url) return <figure className="study-figure uploaded-question-image"><img src={figure.url} alt={figure.alt || 'Hình minh họa câu hỏi'} loading="lazy" /><figcaption>{figure.caption || ''}</figcaption></figure>;
  if (figure.kind === 'biology') return <div className="study-figure bio-figure" dangerouslySetInnerHTML={{ __html: figure.html }} />;
  if (figure.kind === 'chemistry') return <ChemFigure id={figure.id} />;
  return <PhysicsFigure visual={figure.id} />;
}

export default function PracticePage({ initialSubject = 'biology', initialType = 'all', allowedSubjects = ['biology', 'physics', 'chemistry'], questionOverrides = [], bankQuestions = [], bankLoading = false, bankError = '', lessonQuestions = [], onReportQuestion, reportReady = true, reportViaEmail = false, reporterEmail = '', updateVersion = '', onApplyUpdate, onExit, onSubjectChange }) {
  const availableSubjects = useMemo(() => [...new Set(allowedSubjects.filter((id) => Object.hasOwn(subjectMeta, id)))], [allowedSubjects]);
  const allQuestions = useMemo(() => {
    if (lessonQuestions.length) return lessonQuestions;
    const merged = new Map(bankQuestions.map((question) => [question.id, question]));
    for (const override of questionOverrides) {
      if (override.deleted) merged.delete(override.id);
      else merged.set(override.id, { ...merged.get(override.id), ...override });
    }
    return [...merged.values()];
  }, [bankQuestions, questionOverrides, lessonQuestions]);
  const [subject, setSubject] = useState(() => availableSubjects.includes(initialSubject) ? initialSubject : availableSubjects[0] || '');
  const [kind, setKind] = useState(initialType);
  const [topic, setTopic] = useState('all');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [tfDraft, setTfDraft] = useState({});
  const [shortDraft, setShortDraft] = useState('');
  const meta = subjectMeta[subject] || { name: 'Không có môn đang mở', color: 'gray', url: '#' };
  const subjectQuestions = availableSubjects.includes(subject) ? allQuestions.filter(q => q.subject === subject) : [];
  const topicNames = [...new Set(subjectQuestions.map(q => q.topic))];
  const filtered = useMemo(() => subjectQuestions.filter(q => (kind === 'all' || q.type === kind) && (topic === 'all' || q.topic === topic)), [subject, kind, topic]);
  const answered = filtered.filter(q => answers[q.id]?.checked || answers[q.id]?.selfRated).length;
  const countByType = Object.fromEntries(['mcq','truefalse','short'].map(t => [t,subjectQuestions.filter(q=>q.type===t).length]));

  function switchSubject(value) {
    if (!availableSubjects.includes(value)) return;
    setSubject(value); onSubjectChange?.(value); setTopic('all'); setIndex(0); setCustomOrder(null); setShortDraft('');
  }
  function setAnswer(id, value) { setAnswers(prev => ({ ...prev, [id]: { ...prev[id], ...value } })); }
  function goToQuestion(next) { setIndex(Math.max(0, Math.min(next, filtered.length - 1))); setShortDraft(''); }
  function chooseMcq(optionIndex) { setAnswer(item.id, { checked:true, selected:optionIndex, correct:optionIndex===item.answer }); }
  function checkTf() { if (item.statements.some((_,i)=>tfDraft[`${item.id}:${i}`]===undefined)) return; const correct=item.statements.every((s,i)=>tfDraft[`${item.id}:${i}`]===s.answer); setAnswer(item.id,{checked:true,tf:{...tfDraft},correct}); }
  function checkShort() { const val=Number(shortDraft); setAnswer(item.id,{checked:true,selected:val,correct:val===item.answer}); }
  function rateShort(understood) { setAnswer(item.id,{revealed:true,selfRated:true,checked:true,correct:understood}); }
  function randomize() {
    // stable seeded order stored on this session; a refresh returns to the source order
    const reordered=[...filtered]; for(let i=reordered.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[reordered[i],reordered[j]]=[reordered[j],reordered[i]];}
    setCustomOrder(reordered.map(q=>q.id)); setIndex(0);
  }
  const [customOrder,setCustomOrder]=useState(null);
  const [reportOpen,setReportOpen]=useState(false);
  const [reportReason,setReportReason]=useState('Sai đáp án');
  const [reportDetails,setReportDetails]=useState('');
  const [reportError,setReportError]=useState('');
  const [reportSaving,setReportSaving]=useState(false);
  const [reportCooldownUntil,setReportCooldownUntil]=useState(0);
  const [reportCooldownLeft,setReportCooldownLeft]=useState(0);
  const [reportedIds,setReportedIds]=useState(()=>{try{const value=JSON.parse(localStorage.getItem('ontap-hub-reported-questions-v1')||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}catch{return {}}});
  useEffect(()=>{
    if(!reportCooldownUntil)return;
    const tick=()=>{const left=Math.max(0,Math.ceil((reportCooldownUntil-Date.now())/1000));setReportCooldownLeft(left);if(!left)setReportCooldownUntil(0)};
    tick();const timer=setInterval(tick,1000);return()=>clearInterval(timer);
  },[reportCooldownUntil]);
  async function submitReport(){
    if(!item||!onReportQuestion||!reportReady||reportCooldownLeft>0)return;
    setReportSaving(true);setReportError('');
    try{
      await onReportQuestion(item,reportReason,reportDetails);
      setReportedIds(current=>{const next={...current,[item.id]:true};try{localStorage.setItem('ontap-hub-reported-questions-v1',JSON.stringify(next))}catch{}return next});
      setReportOpen(false);setReportDetails('');
    }catch(error){const message=error.message||'Chưa gửi được báo cáo.';setReportError(message);if(/quota|resource-exhausted|chưa phản hồi xác nhận|thời gian chờ/i.test(message))setReportCooldownUntil(Date.now()+60_000)}
    finally{setReportSaving(false)}
  }
  useEffect(() => {
    if (availableSubjects.includes(subject)) return;
    const next = availableSubjects[0] || '';
    setSubject(next);
    setTopic('all');
    setIndex(0);
    setCustomOrder(null);
    if (next) onSubjectChange?.(next);
  }, [availableSubjects, subject, onSubjectChange]);
  const ordered = customOrder ? customOrder.map(id=>filtered.find(q=>q.id===id)).filter(Boolean) : filtered;
  const item = ordered[index];
  const itemResponse = item ? answers[item.id] : null;

  return <section className="practice-page">
    <div className="practice-topline"><button className="back-to-home" onClick={onExit}><ArrowLeft size={15}/> Về tổng quan</button><span className="eyebrow">KHO CÂU HỎI TÍCH HỢP · {allQuestions.length} CÂU</span></div>
    {updateVersion && <div className="practice-update-notice" role="status"><span className="practice-update-dot"/><div><b>Có bản cập nhật đang chờ</b><p>Hãy tiếp tục làm bài. Khi đã làm xong, chọn nút bên cạnh để tải nội dung mới; nếu bạn rời bài, trang sẽ tự cập nhật.</p></div><button onClick={()=>onApplyUpdate?.(updateVersion)}>Làm xong · cập nhật <ArrowRight size={14}/></button></div>}
    <div className="practice-heading"><div><span className="eyebrow section-eyebrow">ÔN TẬP TRONG MỘT KHÔNG GIAN</span><h1>Luyện tập<span className="period">.</span></h1><p>Toàn bộ câu hỏi và lời giải từ ba môn học đã được gom tại đây.</p></div><a className="source-link" href={meta.url} target="_blank" rel="noreferrer">Trang nguồn <ExternalLink size={14}/></a></div>
    {availableSubjects.length === 0 ? <div className="practice-locked"><span><LockKeyhole size={24}/></span><h2>Kho câu hỏi đang khóa</h2><p>Hiện chưa có môn học nào được mở. Quay lại sau hoặc liên hệ quản trị viên.</p><button className="check-answer-button" onClick={onExit}><ArrowLeft size={15}/> Về tổng quan</button></div> : <>
    <div className="practice-controls"><label className="practice-select"><span>MÔN HỌC</span><select value={subject} onChange={e=>switchSubject(e.target.value)}><option value="biology" disabled={!availableSubjects.includes('biology')}>Sinh học 11 · {availableSubjects.includes('biology') ? '136 câu' : 'Đang khóa'}</option><option value="physics" disabled={!availableSubjects.includes('physics')}>Vật lý 11 · {availableSubjects.includes('physics') ? '40 câu' : 'Đang khóa'}</option><option value="chemistry" disabled={!availableSubjects.includes('chemistry')}>Hóa học 11 · {availableSubjects.includes('chemistry') ? '90 câu' : 'Đang khóa'}</option></select><ChevronDown size={15}/></label><label className="practice-select topic-select"><span>CHUYÊN ĐỀ</span><select value={topic} onChange={e=>{setTopic(e.target.value);setIndex(0);setCustomOrder(null)}}><option value="all">Tất cả chuyên đề</option>{topicNames.map(t=><option key={t} value={t}>{t}</option>)}</select><ChevronDown size={15}/></label><button className="shuffle-button" onClick={randomize}><Shuffle size={15}/> Xáo trộn</button></div>
    <div className="practice-types">{['all','mcq','truefalse','short'].map(t=><button key={t} className={kind===t?'active':''} onClick={()=>{setKind(t);setIndex(0);setCustomOrder(null)}}>{typeNames[t]}<span>{t==='all'?subjectQuestions.length:countByType[t]}</span></button>)}</div>
    <div className="practice-progress"><div><span>{meta.name} · {kind==='all'?'Hỗn hợp':typeNames[kind]}</span><b>{filtered.length ? `Câu ${index+1} / ${filtered.length}` : '0 câu'}</b></div><div className="progress-track"><i style={{width:`${filtered.length?((index+1)/filtered.length)*100:0}%`}}/></div></div>
    {bankLoading && !lessonQuestions.length ? <div className="practice-empty"><Sparkles size={27}/><h3>Đang tải ngân hàng câu hỏi</h3><p>Nội dung được lấy từ Firestore sau khi xác minh tài khoản Google.</p></div> : bankError && !lessonQuestions.length ? <div className="practice-empty"><LockKeyhole size={27}/><h3>Chưa tải được kho câu hỏi</h3><p>{bankError}</p></div> : !item ? <div className="practice-empty"><ListChecks size={27}/><h3>Không tìm thấy câu hỏi</h3><p>Đổi môn học, loại câu hỏi hoặc chuyên đề để tiếp tục.</p></div> : <div className="practice-workspace">
      <aside className="question-rail"><div className="rail-head"><span>DANH SÁCH CÂU</span><small>{answered}/{filtered.length} đã làm</small></div><div className="question-index-grid">{ordered.map((q,i)=><button key={q.id} className={`${i===index?'current':''} ${answers[q.id]?.checked||answers[q.id]?.selfRated?(answers[q.id].correct?'correct':'incorrect'):''}`} onClick={()=>goToQuestion(i)}>{i+1}</button>)}</div><div className="rail-key"><span><i className="key-current"/>Đang làm</span><span><i className="key-right"/>Đúng</span><span><i className="key-wrong"/>Sai</span></div><div className="rail-count"><Sparkles size={15}/><span><b>{subjectQuestions.length}</b> câu trong {meta.name}</span></div></aside>
      <article className="question-panel" key={item.id}>
        <div className="question-panel-top"><div><span className={`question-kind-chip ${meta.color}`}>{typeNames[item.type]}</span><span className="question-topic-chip">{item.topic}</span></div><div className="question-panel-actions"><button className={`report-question-button ${reportedIds[item.id]?'reported':''}`} disabled={Boolean(reportedIds[item.id])} onClick={()=>{setReportError('');setReportReason('Sai đáp án');setReportOpen(true)}} title="Báo cáo câu hỏi sai hoặc có lỗi"><Flag size={14}/>{reportedIds[item.id]?'Đã gửi':'Báo lỗi'}</button><span className="question-number">{String(index+1).padStart(2,'0')}</span></div></div>
        <div className="question-prompt"><span className="stem-number">Câu {item.number}.</span> <RichText value={item.prompt} raw={item.rawHtml}/></div>
        <QuestionFigure figure={item.figure}/>
        {item.type==='mcq' && <div className="answer-options">{item.options.map((option,i)=>{
          const selected=itemResponse?.selected===i, right=i===item.answer, revealed=itemResponse?.checked;
          return <button key={i} className={`answer-option ${revealed&&right?'right':revealed&&selected?'wrong':''} ${revealed&&!selected&&!right?'dim':''}`} disabled={revealed} onClick={()=>chooseMcq(i)}><span className="option-letter">{letters[i]}</span><span className="option-copy">{typeof option==='string'&&option.startsWith('@')?<QuestionFigure figure={{kind:'chemistry',id:option.slice(1)}}/>:<RichText value={option} raw={item.rawHtml}/>}</span>{revealed&&right&&<Check size={17}/>}</button>;
        })}</div>}
        {item.type==='truefalse' && <div className="statement-list">{item.statements.map((statement,i)=>{const key=`${item.id}:${i}`,selected=tfDraft[key],revealed=itemResponse?.checked,answer=itemResponse?.tf?.[key];return <div className={`statement-card ${revealed?(answer===statement.answer?'right':'wrong'):''}`} key={key}><div className="statement-title"><span className="statement-letter">{statement.label||String.fromCharCode(97+i)}</span><RichText value={statement.text} raw={item.rawHtml}/></div><div className="tf-choices"><button disabled={revealed} className={selected===true?'chosen':''} onClick={()=>setTfDraft(prev=>({...prev,[key]:true}))}>Đúng</button><button disabled={revealed} className={selected===false?'chosen':''} onClick={()=>setTfDraft(prev=>({...prev,[key]:false}))}>Sai</button></div>{revealed&&<div className="statement-explanation"><b>Đáp án: {statement.answer?'Đúng':'Sai'}.</b> <RichText value={statement.explanation||''} raw={item.rawHtml}/></div>}</div>})}{!itemResponse?.checked&&<button className="check-answer-button" disabled={item.statements.some((_,i)=>tfDraft[`${item.id}:${i}`]===undefined)} onClick={checkTf}>Kiểm tra câu trả lời <ArrowRight size={15}/></button>}</div>}
        {item.type==='short' && item.items?.length>0 && <div className="short-items"><p className="short-instruction">Chọn số lượng nhận định đúng/sai theo yêu cầu trong đề.</p>{item.items.map((entry,i)=><div key={i} className={`short-item ${itemResponse?.checked?(entry.isTarget?'is-target':'not-target'):''}`}><span>{i+1}</span><RichText value={entry.text} raw={item.rawHtml}/>{itemResponse?.checked&&<small>{entry.isTarget?'✓ Tính vào đáp án':'Không tính'} · {entry.note}</small>}</div>)}<div className="short-entry"><label>Số đáp án</label><input type="number" inputMode="numeric" min="0" max={item.maxChoices||99} value={itemResponse?.checked?itemResponse.selected:shortDraft} disabled={itemResponse?.checked} onChange={e=>setShortDraft(e.target.value)} placeholder="Nhập số"/>{!itemResponse?.checked&&<button className="check-answer-button" disabled={shortDraft==='' } onClick={checkShort}>Kiểm tra <ArrowRight size={15}/></button>}</div></div>}
        {item.type==='short'&&!item.items?.length && <div className="sample-answer"><p>Hãy tự trả lời trước, sau đó mở đáp án tham khảo.</p>{itemResponse?.revealed?<div className="sample-answer-text"><b>Đáp án tham khảo</b><RichText value={item.sampleAnswer||''} raw={item.rawHtml}/></div>:<button className="check-answer-button" onClick={()=>setAnswer(item.id,{revealed:true})}>Xem đáp án <ArrowRight size={15}/></button>}</div>}
        {itemResponse?.checked&&<div className={`answer-feedback ${itemResponse.correct?'success':'miss'}`}><strong>{item.type==='short'&&!item.items?.length?(itemResponse.correct?'Mình đã nắm được.':'Đánh dấu để ôn lại nhé.'):(itemResponse.correct?'Chính xác rồi!':'Cùng xem lại nhé.')}</strong>{item.type==='short'&&item.items?.length>0&&<span>Đáp án: {item.answer}</span>}{item.explanation&&<div><b>Giải thích</b><RichText value={item.explanation} raw={item.rawHtml}/></div>}{item.explanationFigure&&<QuestionFigure figure={item.explanationFigure}/>}</div>}
        {item.type==='short'&&!item.items?.length&&itemResponse?.revealed&&!itemResponse?.selfRated&&<div className="self-rate"><span>Bạn đã nắm được ý chính chưa?</span><button onClick={()=>rateShort(true)}>Đã hiểu</button><button onClick={()=>rateShort(false)}>Cần ôn lại</button></div>}
        <div className="question-nav-controls"><button disabled={index===0} onClick={()=>goToQuestion(index-1)}><ArrowLeft size={15}/> Câu trước</button><span>{index+1} / {filtered.length}</span><button disabled={index>=filtered.length-1} onClick={()=>goToQuestion(index+1)}>Câu tiếp <ArrowRight size={15}/></button></div>
      </article>
    </div>}
    {reportOpen && item && <div className="modal-backdrop" onMouseDown={(event)=>event.target===event.currentTarget&&!reportSaving&&setReportOpen(false)}><form className="report-question-modal modal-card" onSubmit={(event)=>{event.preventDefault();submitReport()}}><div className="modal-heading"><div><span className="eyebrow">GÓP Ý ĐỂ CÂU HỎI CHÍNH XÁC HƠN</span><h2>Báo cáo câu hỏi</h2></div><button type="button" className="modal-close" aria-label="Đóng" disabled={reportSaving} onClick={()=>setReportOpen(false)}><X size={19}/></button></div><div className="report-question-context"><b>{meta.name} · {item.topic}</b><p>{String(item.prompt||'').replace(/<[^>]*>/g,' ').slice(0,240)}</p></div><label>Vấn đề<select value={reportReason} onChange={event=>setReportReason(event.target.value)}><option>Sai đáp án</option><option>Giải thích chưa đúng</option><option>Câu hỏi bị lỗi hoặc khó hiểu</option><option>Thiếu hình hoặc dữ kiện</option><option>Khác</option></select></label>{reporterEmail ? <div className="report-account-email"><span>Email phản hồi từ tài khoản đang đăng nhập</span><b>{reporterEmail}</b></div> : <div className="report-account-email guest"><span>Bạn đang dùng với tư cách khách</span><b>Báo cáo sẽ không kèm email liên hệ. Đăng nhập để admin có thể phản hồi.</b></div>}<label>Mô tả thêm<textarea rows="3" maxLength="1200" value={reportDetails} onChange={event=>setReportDetails(event.target.value)} placeholder="Cho quản trị viên biết chi tiết để kiểm tra…" /></label>{!reportReady&&<div className="auth-error"><Filter size={15}/><span>Chưa cấu hình dịch vụ gửi báo cáo. Cần bật EmailJS hoặc Firebase Database; nội dung chưa được gửi.</span></div>}{reportError&&<div className="auth-error">{reportError}</div>}<div className="form-actions"><button type="button" className="cancel-button" disabled={reportSaving} onClick={()=>setReportOpen(false)}>Hủy</button><button type="submit" className="primary-button" disabled={reportSaving||!reportReady||reportCooldownLeft>0}><Flag size={15}/>{reportSaving?'Đang gửi…':reportCooldownLeft>0?`Chờ ${reportCooldownLeft}s`:reportReady?(reportViaEmail?'Gửi email cho admin':'Gửi báo cáo'):'Chưa kết nối'}</button></div><small className="report-privacy-note">{reporterEmail?'Email tài khoản chỉ được gửi kèm báo cáo cho admin để phản hồi.':'Báo cáo gửi ẩn danh vì bạn chưa đăng nhập.'} Vui lòng không ghi thông tin cá nhân khác trong mô tả.</small></form></div>}
    <div className="practice-origin"><Filter size={14}/> Câu hỏi, đáp án và lời giải được đồng bộ khi máy chủ được cấu hình; tiến độ luyện tập lưu trên thiết bị này.</div>
    </>}
  </section>;
}
