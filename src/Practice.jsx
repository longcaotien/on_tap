import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, FastForward, Filter, Flag, Flame,
  ListChecks, LockKeyhole, Maximize2, Pause, RotateCcw, Shuffle, Sparkles, X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import katex from 'katex';
import 'katex/contrib/mhchem';
import 'katex/dist/katex.min.css';
import { Figure as ChemFigure } from './integrated/ChemFigures.tsx';
import { PhysicsFigure } from './integrated/PhysicsFigures.tsx';
import { PhysicsExtraFigure } from './integrated/PhysicsExtraFigures.tsx';
import bank from './data/questionBank.json';
import { PRACTICE_STATE_KEY } from './config/constants.js';
import { ModalPortal } from './components/ui/ModalPortal.jsx';
import {
  RollingValue,
  backdropMotion,
  checkPopSpring,
  clearMotionStyle,
  drawerVariants,
  lightboxBackdropMotion,
  lightboxCardMotion,
  modalCardMotion,
  noticeBannerVariants,
  playMcqOutcome,
  playQuestionContentStagger,
  playRailButtonPulse,
  playRailRefreshWave,
  playResetWave,
  playSelfRateFeedback,
  playShortItemsOutcome,
  playShuffleWave,
  playTfOutcome,
  questionCardVariants,
  selfRateVariants,
  statementExplanationVariants,
  usePracticeEntrance,
  useProgressBarMotion,
  useRailAutoScroll,
} from './motion/practice.jsx';
import {
  useAutoAdvance,
  useHorizontalSwipe,
  useIdleQuestionPrefetch,
  useQuestionScrollAnchor,
  useTapGuard,
} from './motion/usePracticeOptimizers.js';

const AUTO_ADVANCE_KEY = 'ontap-hub-auto-advance-v1';
const AUTO_ADVANCE_FAST_MS = 750;
const AUTO_ADVANCE_SLOW_MS = 2600;
const AUTO_ADVANCE_SLOW_LONG_MS = 3400;
const RICH_TOKEN_RE = /(\{\{[^}]+?\}\}|\$\$[\s\S]+?\$\$|\$[^$]+?\$|\*\*[^*]+?\*\*|\n)/g;

const subjectMeta = {
  biology: { name: 'Sinh học', color: 'sage' },
  physics: { name: 'Vật lý', color: 'blue' },
  physicsExtra: { name: 'Vật lý làm thêm', color: 'teal' },
  chemistry: { name: 'Hóa học', color: 'coral' },
  informatics: { name: 'Tin học', color: 'violet' },
};
const typeNames = { all: 'Tất cả', mcq: 'Trắc nghiệm', truefalse: 'Đúng – Sai', short: 'Trả lời ngắn' };
const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

function loadPracticeState() {
  try {
    const raw = JSON.parse(localStorage.getItem(PRACTICE_STATE_KEY) || '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { answers: {}, tfDraft: {}, optionOrders: {} };
    return {
      answers: raw.answers && typeof raw.answers === 'object' && !Array.isArray(raw.answers) ? raw.answers : {},
      tfDraft: raw.tfDraft && typeof raw.tfDraft === 'object' && !Array.isArray(raw.tfDraft) ? raw.tfDraft : {},
      optionOrders: raw.optionOrders && typeof raw.optionOrders === 'object' && !Array.isArray(raw.optionOrders) ? raw.optionOrders : {},
    };
  } catch {
    return { answers: {}, tfDraft: {}, optionOrders: {} };
  }
}

function shuffledIndices(n) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function optionOrderFor(orders, question) {
  if (!question || question.type !== 'mcq') return null;
  const order = orders[question.id];
  if (!Array.isArray(order) || order.length !== question.options.length) return null;
  return order;
}

const texCache = new Map();
function tex(source, display = false, chem = false) {
  const key = `${display ? 1 : 0}:${chem ? 1 : 0}:${source}`;
  const cached = texCache.get(key);
  if (cached !== undefined) return cached;
  try {
    const rendered = katex.renderToString(chem ? `\\ce{${source}}` : source, { throwOnError: false, displayMode: display, strict: false, output: 'html' });
    texCache.set(key, rendered);
    return rendered;
  } catch {
    return source;
  }
}

function prewarmRichText(value) {
  if (!value || typeof value !== 'string') return;
  if (!value.includes('$') && !value.includes('{{')) return;
  const parts = value.split(RICH_TOKEN_RE);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('{{')) tex(part.slice(2, -2), false, true);
    else if (part.startsWith('$$')) tex(part.slice(2, -2), true);
    else if (part.startsWith('$')) tex(part.slice(1, -1));
    else if (part.startsWith('**')) prewarmRichText(part.slice(2, -2));
  }
}

const RichText = memo(function RichText({ value = '', raw = false, className = '' }) {
  if (raw) return <div className={`question-rich-html ${className}`} dangerouslySetInnerHTML={{ __html: value }} />;
  const parts = String(value).split(RICH_TOKEN_RE);
  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (!part) return null;
        if (part === '\n') return <br key={index} />;
        if (part.startsWith('{{')) return <span key={index} dangerouslySetInnerHTML={{ __html: tex(part.slice(2, -2), false, true) }} />;
        if (part.startsWith('$$')) return <span className="math-block" key={index} dangerouslySetInnerHTML={{ __html: tex(part.slice(2, -2), true) }} />;
        if (part.startsWith('$')) return <span key={index} dangerouslySetInnerHTML={{ __html: tex(part.slice(1, -1)) }} />;
        if (part.startsWith('**')) return <strong key={index}><RichText value={part.slice(2, -2)} /></strong>;
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
});

function renderFigureNode(figure, { compact = false, correct = false } = {}) {
  if (figure.kind === 'image' && figure.url) {
    return (
      <figure className={`study-figure uploaded-question-image ${compact ? 'is-compact' : ''}`}>
        <img src={figure.url} alt={figure.alt || 'Hình minh họa câu hỏi'} loading="lazy" decoding="async" />
        {figure.caption && <figcaption>{figure.caption}</figcaption>}
      </figure>
    );
  }
  if (figure.kind === 'biology') {
    const html = figure.html ? figure.html.replace(/<img(?![^>]*\bdecoding=)/gi, '<img decoding="async"') : '';
    return <div className={`study-figure bio-figure ${compact ? 'is-compact' : ''}`} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  if (figure.kind === 'chemistry') {
    return <ChemFigure id={figure.id} compact={compact} correct={correct} />;
  }
  if (figure.kind === 'physicsExtra') {
    return <PhysicsExtraFigure visual={figure.id} />;
  }
  return <PhysicsFigure visual={figure.id} />;
}

function getZoomFrameClass(figure, compact) {
  if (compact) return 'figure-zoom-frame--compact';
  if (figure.kind === 'chemistry') {
    if (figure.id?.startsWith?.('graph:')) return 'figure-zoom-frame--compact';
    return ['q76', 'diol', 'benzene', 'n2', 'nh3', 'hbond'].includes(figure.id)
      ? 'figure-zoom-frame--small'
      : 'figure-zoom-frame--diagram';
  }
  if (figure.kind === 'physics' || figure.kind === 'physicsExtra') {
    if (figure.id === 'spectrum') return 'figure-zoom-frame--spectrum';
    if (figure.id === 'rover') return 'figure-zoom-frame--rover';
    return 'figure-zoom-frame--graph';
  }
  return 'figure-zoom-frame--media';
}

function QuestionFigure({ figure, compact = false, correct = false, onZoom }) {
  if (!figure) return null;
  const content = renderFigureNode(figure, { compact, correct });
  if (!onZoom) return content;
  return (
    <div className={`figure-zoom-frame ${getZoomFrameClass(figure, compact)}`}>
      <div
        className="figure-zoom-surface"
        role="button"
        tabIndex={0}
        aria-label="Nhấn để phóng to hình minh họa"
        onClick={() => onZoom(figure)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onZoom(figure);
          }
        }}
      >
        {content}
        <span className="figure-zoom-hint" aria-hidden="true">
          <Maximize2 size={11} />
          <span>Phóng to</span>
        </span>
      </div>
    </div>
  );
}

function FigureLightbox({ figure, onClose }) {
  return (
    <ModalPortal onClose={onClose}>
      <motion.div
        className="figure-lightbox-backdrop"
        variants={lightboxBackdropMotion}
        initial="initial"
        animate="animate"
        exit="exit"
        role="dialog"
        aria-modal="true"
        aria-label="Xem hình minh họa phóng to"
        onMouseDown={(event) => event.target === event.currentTarget && onClose()}
      >
        <motion.div className="figure-lightbox-card" variants={lightboxCardMotion}>
          <div className="figure-lightbox-head">
            <span className="eyebrow">HÌNH MINH HỌA · PHÓNG TO</span>
            <button type="button" className="modal-close" aria-label="Đóng hình phóng to" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
          <div className="figure-lightbox-body">
            {renderFigureNode(figure, { compact: false, correct: Boolean(figure.id?.startsWith?.('graph:')) })}
          </div>
          <p className="figure-lightbox-tip">Nhấn ra ngoài hoặc phím Esc để đóng</p>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
}

function QuestionCard({
  item, itemResponse, meta, index, direction, tfDraft, shortDraft, isReported, latestOutcome,
  onOpenReport, onZoomFigure, onChooseMcq, onSelectTf, onCheckTf, onChangeShort, onCheckShort, onRevealSample, onRateShort,
}) {
  const panelRef = useRef(null);
  const lastOutcomeRef = useRef(0);
  const isFreshOutcome = latestOutcome?.id === item.id;
  const freshTone = isFreshOutcome && itemResponse?.checked ? (itemResponse.correct ? 'is-fresh-right' : 'is-fresh-wrong') : '';

  useEffect(() => {
    const el = panelRef.current;
    if (!el || itemResponse?.checked) return undefined;
    const tween = playQuestionContentStagger(el);
    return () => { tween?.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return undefined;
    const early = window.setTimeout(() => clearMotionStyle(el), 300);
    const late = window.setTimeout(() => clearMotionStyle(el), 900);
    return () => { window.clearTimeout(early); window.clearTimeout(late); };
  }, [item.id]);

  useEffect(() => {
    if (!latestOutcome || latestOutcome.id !== item.id || latestOutcome.seq === lastOutcomeRef.current) return undefined;
    lastOutcomeRef.current = latestOutcome.seq;
    const el = panelRef.current;
    if (!el) return undefined;
    if (latestOutcome.kind === 'mcq') return playMcqOutcome(el, latestOutcome.selected, latestOutcome.answer);
    if (latestOutcome.kind === 'truefalse') return playTfOutcome(el, latestOutcome.results);
    if (latestOutcome.kind === 'short-items') return playShortItemsOutcome(el, latestOutcome.correct);
    if (latestOutcome.kind === 'short-rate') return playSelfRateFeedback(el, latestOutcome.correct);
    return undefined;
  }, [latestOutcome, item.id]);

  const allTfChosen = item.type === 'truefalse' && !item.statements.some((_, i) => tfDraft[`${item.id}:${i}`] === undefined);
  const hasFigureOptions = item.type === 'mcq' && item.options.some((option) => typeof option === 'string' && option.startsWith('@'));

  return (
    <motion.article
      ref={panelRef}
      className={`question-panel ${freshTone}`}
      custom={direction}
      variants={questionCardVariants}
      initial="enter"
      animate="center"
      onAnimationComplete={() => clearMotionStyle(panelRef.current)}
    >
      <div className="question-panel-top">
        <div>
          <span className={`question-kind-chip ${meta.color}`}>{typeNames[item.type]}</span>
          <span className="question-topic-chip">{item.topic}</span>
        </div>
        <div className="question-panel-actions">
          <button className={`report-question-button ${isReported ? 'reported' : ''}`} disabled={isReported} onClick={onOpenReport} title="Báo cáo câu hỏi sai hoặc có lỗi">
            <Flag size={14} />{isReported ? 'Đã gửi' : 'Báo lỗi'}
          </button>
          <span className="question-number">{String(index + 1).padStart(2, '0')}</span>
        </div>
      </div>

      <div className="question-prompt">
        <span className="stem-number">Câu {item.number}.</span> <RichText value={item.prompt} raw={item.rawHtml} />
      </div>

      <QuestionFigure figure={item.figure} onZoom={onZoomFigure} />

      {item.type === 'mcq' && (
        <div className={`answer-options ${hasFigureOptions ? 'answer-options--figures' : ''}`}>
          {item.options.map((option, i) => {
            const selected = itemResponse?.selected === i;
            const right = i === item.answer;
            const revealed = Boolean(itemResponse?.checked);
            const animateBadge = isFreshOutcome && revealed;
            return (
              <button
                key={`${item.id}-opt-${i}`}
                type="button"
                className={`answer-option ${revealed && right ? 'right' : revealed && selected ? 'wrong' : ''} ${revealed && !selected && !right ? 'dim' : ''}`}
                disabled={revealed}
                onClick={() => onChooseMcq(i)}
              >
                <span className="option-letter">{letters[i]}</span>
                <span className="option-copy">
                  {typeof option === 'string' && option.startsWith('@')
                    ? <QuestionFigure figure={{ kind: 'chemistry', id: option.slice(1) }} />
                    : <RichText value={option} raw={item.rawHtml} />}
                </span>
                {revealed && right && (
                  <motion.span className="option-state-icon is-right" initial={animateBadge ? { scale: 0, rotate: -26, opacity: 0 } : false} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={checkPopSpring}>
                    <Check size={16} />
                  </motion.span>
                )}
                {revealed && selected && !right && (
                  <motion.span className="option-state-icon is-wrong" initial={animateBadge ? { scale: 0, rotate: 24, opacity: 0 } : false} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={checkPopSpring}>
                    <X size={15} />
                  </motion.span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {item.type === 'truefalse' && (
        <div className="statement-list">
          {item.statements.map((statement, i) => {
            const key = `${item.id}:${i}`;
            const selected = tfDraft[key];
            const revealed = Boolean(itemResponse?.checked);
            const answer = itemResponse?.tf?.[key];
            const isChoiceRight = revealed && answer === statement.answer;
            return (
              <div className={`statement-card ${selected !== undefined && !revealed ? 'has-draft' : ''} ${revealed ? (isChoiceRight ? 'right' : 'wrong') : ''}`} key={key}>
                <div className="statement-title">
                  <span className="statement-letter">{statement.label || String.fromCharCode(97 + i)}</span>
                  <RichText value={statement.text} raw={item.rawHtml} />
                </div>
                <div className="tf-choices">
                  <button type="button" disabled={revealed} className={selected === true ? 'chosen' : ''} onClick={() => onSelectTf(key, true)}>Đúng</button>
                  <button type="button" disabled={revealed} className={selected === false ? 'chosen' : ''} onClick={() => onSelectTf(key, false)}>Sai</button>
                </div>
                <AnimatePresence initial={false}>
                  {revealed && (
                    <motion.div variants={statementExplanationVariants} initial="initial" animate="animate" exit="exit">
                      <div className="statement-explanation">
                        <b>Đáp án: {statement.answer ? 'Đúng' : 'Sai'}.</b> <RichText value={statement.explanation || ''} raw={item.rawHtml} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
          {!itemResponse?.checked && (
            <button type="button" className={`check-answer-button ${allTfChosen ? 'is-ready' : ''}`} disabled={!allTfChosen} onClick={onCheckTf}>
              Kiểm tra câu trả lời <ArrowRight size={15} />
            </button>
          )}
        </div>
      )}

      {item.type === 'short' && item.items?.length > 0 && (
        <div className="short-items">
          <p className="short-instruction">Đếm số lượng nhận định đúng/sai theo yêu cầu trong đề (nhấn Enter để kiểm tra).</p>
          {item.items.map((entry, i) => (
            <div key={i} className={`short-item ${itemResponse?.checked ? (entry.isTarget ? 'is-target' : 'not-target') : ''}`}>
              <span>{i + 1}</span>
              <RichText value={entry.text} raw={item.rawHtml} />
              {itemResponse?.checked && <small>{entry.isTarget ? '✓ Tính vào đáp án' : 'Không tính'} · {entry.note}</small>}
            </div>
          ))}
          <form className="short-entry" onSubmit={(e) => { e.preventDefault(); if (!itemResponse?.checked && shortDraft.trim() !== '') onCheckShort(); }}>
            <label htmlFor={`short-input-${item.id}`}>Số đáp án</label>
            <input
              id={`short-input-${item.id}`}
              type="text"
              inputMode="decimal"
              value={itemResponse?.checked ? String(itemResponse.selected) : shortDraft}
              disabled={itemResponse?.checked}
              onChange={(e) => onChangeShort(e.target.value)}
              placeholder="Nhập số"
            />
            {!itemResponse?.checked && (
              <button type="submit" className="check-answer-button" disabled={shortDraft.trim() === ''}>
                Kiểm tra <ArrowRight size={15} />
              </button>
            )}
          </form>
        </div>
      )}

      {item.type === 'short' && !item.items?.length && (
        <div className="sample-answer">
          <p>Hãy tự trả lời trước, sau đó mở đáp án tham khảo.</p>
          {itemResponse?.revealed ? (
            <div className="sample-answer-appear">
              <div className="sample-answer-text">
                <b>Đáp án tham khảo</b>
                <RichText value={item.sampleAnswer || ''} raw={item.rawHtml} />
              </div>
            </div>
          ) : (
            <button type="button" className="check-answer-button" onClick={onRevealSample}>
              Xem đáp án <ArrowRight size={15} />
            </button>
          )}
        </div>
      )}

      <AnimatePresence initial={false}>
        {itemResponse?.checked && (
          <motion.div key={`feedback-${item.id}`} variants={drawerVariants} initial="initial" animate="animate" exit="exit">
            <div className={`answer-feedback ${itemResponse.correct ? 'success' : 'miss'}`}>
              <div className="answer-feedback-head">
                <strong>
                  {item.type === 'short' && !item.items?.length
                    ? (itemResponse.correct ? 'Mình đã nắm được.' : 'Đánh dấu để ôn lại nhé.')
                    : (itemResponse.correct ? 'Chính xác rồi!' : 'Cùng xem lại nhé.')}
                </strong>
                {itemResponse.correct && (
                  <motion.span className="feedback-spark-mark" aria-hidden="true" initial={isFreshOutcome ? { scale: 0, rotate: -45 } : false} animate={{ scale: 1, rotate: 0 }} transition={checkPopSpring}>✳</motion.span>
                )}
              </div>
              {item.type === 'short' && item.items?.length > 0 && <span>Đáp án: <b>{item.answer}</b></span>}
              {item.explanation && <div><b>Giải thích</b><RichText value={item.explanation} raw={item.rawHtml} /></div>}
              {item.explanationFigure && (
                <QuestionFigure figure={item.explanationFigure} compact correct={Boolean(item.explanationFigure.id?.startsWith?.('graph:'))} onZoom={onZoomFigure} />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {item.type === 'short' && !item.items?.length && itemResponse?.revealed && !itemResponse?.selfRated && (
          <motion.div key={`rate-${item.id}`} className="self-rate" variants={selfRateVariants} initial="initial" animate="animate" exit="exit">
            <span>Bạn đã nắm được ý chính chưa?</span>
            <button type="button" onClick={() => onRateShort(true)}>Đã hiểu</button>
            <button type="button" onClick={() => onRateShort(false)}>Cần ôn lại</button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

const QuestionNavBar = memo(function QuestionNavBar({ index, total, direction, pendingAdvance, advanceBarRef, onGoTo, onCancelAdvance }) {
  return (
    <div className="question-nav-dock">
      <AnimatePresence initial={false}>
        {pendingAdvance && (
          <motion.div key={`adv-${pendingAdvance.seq}`} className={`auto-advance-bar ${pendingAdvance.correct ? 'is-fast' : 'is-slow'}`} variants={noticeBannerVariants} initial="initial" animate="animate" exit="exit" role="status">
            <div className="auto-advance-copy">
              <span>
                {pendingAdvance.correct
                  ? 'Chính xác · tự chuyển nhanh sang câu tiếp…'
                  : 'Chưa đúng · xem lại giải thích nhé…'}
              </span>
              <button type="button" className="auto-advance-hold" onClick={onCancelAdvance}>
                <Pause size={12} /> Giữ lại
              </button>
            </div>
            <div className="auto-advance-track" aria-hidden="true"><i ref={advanceBarRef} /></div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="question-nav-controls">
        <button type="button" className="nav-prev" disabled={index === 0} onClick={() => onGoTo(index - 1)}>
          <ArrowLeft size={15} /> Câu trước
        </button>
        <span className="nav-counter">
          <RollingValue value={index + 1} direction={direction || 1} /> / {total}
        </span>
        <button type="button" className="nav-next" disabled={index >= total - 1} onClick={() => onGoTo(index + 1)}>
          Câu tiếp <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
});

const QuestionRail = memo(function QuestionRail({
  ordered, answers, index, answered, filteredLength, subjectCount, metaName,
  railFilter, onRailFilter, railGridRef, onGoTo, onRetryWrong, wrongCount,
}) {
  const visibleEntries = useMemo(() => ordered.map((q, i) => ({ q, i })).filter(({ q }) => {
    const qAns = answers[q.id];
    const done = Boolean(qAns?.checked || qAns?.selfRated);
    if (railFilter === 'todo') return !done;
    if (railFilter === 'wrong') return done && !qAns.correct;
    return true;
  }), [ordered, answers, railFilter]);

  return (
    <aside className="question-rail">
      <div className="rail-head">
        <span>DANH SÁCH CÂU</span>
        <small><RollingValue value={answered} direction={1} />/{filteredLength}</small>
      </div>
      <div className="rail-filter-pills" role="tablist" aria-label="Lọc câu trong danh sách">
        <button type="button" role="tab" aria-selected={railFilter === 'all'} className={railFilter === 'all' ? 'active' : ''} onClick={() => onRailFilter('all')}>Tất cả</button>
        <button type="button" role="tab" aria-selected={railFilter === 'todo'} className={railFilter === 'todo' ? 'active' : ''} onClick={() => onRailFilter('todo')}>Chưa làm</button>
        <button type="button" role="tab" aria-selected={railFilter === 'wrong'} className={railFilter === 'wrong' ? 'active' : ''} onClick={() => onRailFilter('wrong')}>Làm sai</button>
      </div>
      {wrongCount > 0 && (
        <button type="button" className="retry-wrong-button" onClick={onRetryWrong}>
          <RotateCcw size={14} /> Làm lại câu sai <b>{wrongCount}</b>
        </button>
      )}
      <div className="question-index-grid" ref={railGridRef}>
        {visibleEntries.length ? visibleEntries.map(({ q, i }) => {
          const qAns = answers[q.id];
          const statusClass = qAns?.checked || qAns?.selfRated ? (qAns.correct ? 'correct' : 'incorrect') : '';
          return (
            <button key={q.id} type="button" className={`${i === index ? 'current' : ''} ${statusClass}`} onClick={() => onGoTo(i)}>
              {i + 1}
            </button>
          );
        }) : <span style={{ gridColumn: '1 / -1', fontSize: '0.76rem', color: 'var(--subtle)', textAlign: 'center', padding: '12px 0' }}>Không có câu nào</span>}
      </div>
      <div className="rail-key">
        <span><i className="key-current" />Đang làm</span>
        <span><i className="key-right" />Đúng</span>
        <span><i className="key-wrong" />Sai</span>
      </div>
      <div className="rail-count">
        <Sparkles size={14} />
        <span><b>{subjectCount}</b> câu trong {metaName}</span>
      </div>
    </aside>
  );
});

export default function PracticePage({
  initialSubject = 'biology', initialType = 'all',
  allowedSubjects = ['biology', 'physics', 'physicsExtra', 'chemistry', 'informatics'],
  questionOverrides = [], lessonQuestions = [],
  onReportQuestion, onAnswersChange, reportReady = true, reportViaEmail = false, reporterEmail = '',
  updateVersion = '', onApplyUpdate, onExit, onSubjectChange,
}) {
  const initialState = useMemo(() => (lessonQuestions.length > 0 ? { answers: {}, tfDraft: {}, optionOrders: {} } : loadPracticeState()), [lessonQuestions.length]);
  const availableSubjects = useMemo(() => [...new Set(allowedSubjects.filter((id) => Object.hasOwn(subjectMeta, id)))], [allowedSubjects]);
  const allQuestions = useMemo(() => {
    if (lessonQuestions.length) return lessonQuestions;
    const merged = new Map(bank.questions.map((question) => [question.id, question]));
    for (const override of questionOverrides) {
      if (override.deleted) merged.delete(override.id);
      else merged.set(override.id, { ...merged.get(override.id), ...override });
    }
    return [...merged.values()];
  }, [questionOverrides, lessonQuestions]);

  const [subject, setSubject] = useState(() => (availableSubjects.includes(initialSubject) ? initialSubject : availableSubjects[0] || ''));
  const [kind, setKind] = useState(initialType);
  const [topic, setTopic] = useState('all');
  const [railFilter, setRailFilter] = useState('all');
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [shuffleKey, setShuffleKey] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [restartOpen, setRestartOpen] = useState(false);
  const [resetNotice, setResetNotice] = useState('');
  const [zoomFigure, setZoomFigure] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(() => {
    try { const saved = localStorage.getItem(AUTO_ADVANCE_KEY); return saved === null ? true : saved === '1'; }
    catch { return true; }
  });
  const [pendingAdvance, setPendingAdvance] = useState(null);
  const [navSeq, setNavSeq] = useState(0);
  const [progressPulse, setProgressPulse] = useState(0);
  const [latestOutcome, setLatestOutcome] = useState(null);
  const [streak, setStreak] = useState(0);
  const streakRef = useRef(0);
  const [answers, setAnswers] = useState(initialState.answers);
  const [tfDraft, setTfDraft] = useState(initialState.tfDraft);
  const [shortDraft, setShortDraft] = useState('');
  const [customOrder, setCustomOrder] = useState(null);
  const [optionOrders, setOptionOrders] = useState(initialState.optionOrders);
  const optionShuffleRef = useRef(false);

  const scopeRef = useRef(null);
  const stageRef = useRef(null);
  const advanceBarRef = useRef(null);
  const railGridRef = useRef(null);
  const shuffleIconRef = useRef(null);
  const resetIconRef = useRef(null);
  const posBarRef = useRef(null);
  const ansBarRef = useRef(null);
  const sheenRef = useRef(null);
  const outcomeSeqRef = useRef(0);
  const advanceSeqRef = useRef(0);
  const indexRef = useRef(index);
  indexRef.current = index;
  const prevFilterSignatureRef = useRef(`${subject}:${kind}:${topic}`);
  const canTap = useTapGuard(170);
  const isOverlayOpen = Boolean(zoomFigure || reportOpen || restartOpen);

  useEffect(() => {
    if (lessonQuestions.length > 0) return;
    try {
      localStorage.setItem(PRACTICE_STATE_KEY, JSON.stringify({ answers, tfDraft, optionOrders }));
    } catch { /* ignore quota errors */ }
    onAnswersChange?.();
  }, [answers, tfDraft, optionOrders, onAnswersChange, lessonQuestions.length]);

  const meta = subjectMeta[subject] || { name: 'Không có môn đang mở', color: 'gray' };
  const subjectQuestions = useMemo(
    () => (availableSubjects.includes(subject) ? allQuestions.filter((q) => q.subject === subject) : []),
    [availableSubjects, allQuestions, subject],
  );
  const topicNames = useMemo(() => [...new Set(subjectQuestions.map((q) => q.topic))], [subjectQuestions]);
  const topicQuestions = useMemo(
    () => subjectQuestions.filter((q) => topic === 'all' || q.topic === topic),
    [subjectQuestions, topic],
  );
  const countByType = useMemo(() => {
    const counts = { mcq: 0, truefalse: 0, short: 0 };
    for (const q of topicQuestions) {
      if (q.type in counts) counts[q.type] += 1;
    }
    return counts;
  }, [topicQuestions]);
  const filtered = useMemo(
    () => topicQuestions.filter((q) => kind === 'all' || q.type === kind),
    [topicQuestions, kind],
  );

  const { answered, correctCount } = useMemo(() => {
    let ans = 0;
    let right = 0;
    for (const q of filtered) {
      const entry = answers[q.id];
      if (entry?.checked || entry?.selfRated) {
        ans += 1;
        if (entry.correct) right += 1;
      }
    }
    return { answered: ans, correctCount: right };
  }, [filtered, answers]);
  const totalAnswered = useMemo(() => Object.values(answers).filter((e) => e?.checked || e?.selfRated).length, [answers]);
  const isAllDone = filtered.length > 0 && answered === filtered.length;
  const accuracy = filtered.length ? Math.round((correctCount / filtered.length) * 100) : 0;
  const canRestart = answered > 0 || index > 0 || customOrder !== null;

  const ordered = useMemo(() => {
    if (!customOrder) return filtered;
    const byId = new Map(filtered.map((q) => [q.id, q]));
    return customOrder.map((id) => byId.get(id)).filter(Boolean);
  }, [customOrder, filtered]);
  const item = ordered[index];
  const itemResponse = item ? answers[item.id] : null;
  const cardOrder = optionOrderFor(optionOrders, item);
  const cardItem = useMemo(() => {
    if (!item || !cardOrder) return item;
    return {
      ...item,
      options: cardOrder.map((originalIndex) => item.options[originalIndex]),
      answer: cardOrder.indexOf(item.answer),
    };
  }, [item, cardOrder]);

  const filterSignature = `${subject}:${kind}:${topic}`;
  const positionRatio = filtered.length ? (index + 1) / filtered.length : 0;
  const answeredRatio = filtered.length ? answered / filtered.length : 0;

  usePracticeEntrance(scopeRef, availableSubjects.length > 0);
  useProgressBarMotion(posBarRef, ansBarRef, sheenRef, positionRatio, answeredRatio, progressPulse);
  useQuestionScrollAnchor(stageRef, navSeq);
  useRailAutoScroll(railGridRef, railFilter === 'all' ? index : -1, `${filterSignature}:${shuffleKey}:${resetKey}`);
  useIdleQuestionPrefetch(ordered, index, prewarmRichText);

  useEffect(() => {
    if (!optionShuffleRef.current || !item || item.type !== 'mcq') return;
    setOptionOrders((prev) => (prev[item.id] ? prev : { ...prev, [item.id]: shuffledIndices(item.options.length) }));
  }, [item]);

  const cancelAutoAdvance = useCallback(() => setPendingAdvance(null), []);
  useEffect(() => { if (isOverlayOpen) setPendingAdvance(null); }, [isOverlayOpen]);
  useEffect(() => { if (!resetNotice) return undefined; const t = window.setTimeout(() => setResetNotice(''), 2600); return () => window.clearTimeout(t); }, [resetNotice]);
  useEffect(() => {
    if (prevFilterSignatureRef.current === filterSignature) return undefined;
    prevFilterSignatureRef.current = filterSignature;
    const wave = playRailRefreshWave(railGridRef.current);
    return () => { wave?.kill(); };
  }, [filterSignature]);

  function toggleAutoAdvance() {
    setAutoAdvance((prev) => {
      const next = !prev;
      try { localStorage.setItem(AUTO_ADVANCE_KEY, next ? '1' : '0'); } catch { /* ignore */ }
      if (!next) setPendingAdvance(null);
      return next;
    });
  }

  function scheduleAutoAdvance(question, isCorrect, currentIndex) {
    if (!autoAdvance || !question || isOverlayOpen || currentIndex >= ordered.length - 1) return;
    const hasRich = Boolean(question.explanationFigure) || (typeof question.explanation === 'string' && question.explanation.length > 140);
    setPendingAdvance({
      id: question.id,
      targetIndex: currentIndex + 1,
      correct: isCorrect,
      durationMs: isCorrect ? AUTO_ADVANCE_FAST_MS : (hasRich ? AUTO_ADVANCE_SLOW_LONG_MS : AUTO_ADVANCE_SLOW_MS),
      seq: ++advanceSeqRef.current,
    });
  }

  function recordOutcome(payload) {
    setLatestOutcome({ ...payload, seq: ++outcomeSeqRef.current });
    setProgressPulse((k) => k + 1);
    playRailButtonPulse(railGridRef.current, payload.railIndex, payload.correct);
    if (payload.correct) {
      const next = streakRef.current + 1;
      streakRef.current = next;
      setStreak(next);
    } else {
      streakRef.current = 0;
      setStreak(0);
    }
  }

  function switchSubject(value) {
    if (!availableSubjects.includes(value) || value === subject) return;
    setPendingAdvance(null);
    setDirection(0);
    setSubject(value);
    onSubjectChange?.(value);
    setTopic('all');
    setRailFilter('all');
    setIndex(0);
    setCustomOrder(null);
    setShortDraft('');
    streakRef.current = 0;
    setStreak(0);
    setProgressPulse((k) => k + 1);
    setNavSeq((k) => k + 1);
  }

  function switchKind(nextKind) {
    if (nextKind === kind) return;
    setPendingAdvance(null);
    setDirection(0);
    setKind(nextKind);
    setIndex(0);
    setCustomOrder(null);
    setShortDraft('');
    setProgressPulse((k) => k + 1);
    setNavSeq((k) => k + 1);
  }

  function switchTopic(nextTopic) {
    if (nextTopic === topic) return;
    setPendingAdvance(null);
    setDirection(0);
    setTopic(nextTopic);
    setIndex(0);
    setCustomOrder(null);
    setShortDraft('');
    setProgressPulse((k) => k + 1);
    setNavSeq((k) => k + 1);
  }

  function setAnswer(id, value) {
    setAnswers((prev) => ({ ...prev, [id]: { ...prev[id], ...value } }));
  }

  const goToQuestion = useCallback((next) => {
    const clamped = Math.max(0, Math.min(next, ordered.length - 1));
    setPendingAdvance(null);
    if (clamped === indexRef.current) return;
    setDirection(clamped > indexRef.current ? 1 : -1);
    setIndex(clamped);
    setShortDraft('');
    setProgressPulse((k) => k + 1);
    setNavSeq((k) => k + 1);
  }, [ordered.length]);

  useAutoAdvance({ pending: pendingAdvance, barRef: advanceBarRef, paused: isOverlayOpen, onAdvance: goToQuestion, onCancel: cancelAutoAdvance });
  useHorizontalSwipe(stageRef, {
    enabled: !isOverlayOpen && ordered.length > 1,
    onPrev: () => goToQuestion(indexRef.current - 1),
    onNext: () => goToQuestion(indexRef.current + 1),
  });

  const chooseMcq = useCallback((optionIndex, answerIndex = cardItem?.answer) => {
    if (!item || itemResponse?.checked || !canTap()) return;
    const correct = optionIndex === answerIndex;
    setAnswer(item.id, { checked: true, selected: optionIndex, correct });
    recordOutcome({ id: item.id, kind: 'mcq', selected: optionIndex, answer: answerIndex, correct, railIndex: index });
    scheduleAutoAdvance(item, correct, index);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, itemResponse, cardItem?.answer, canTap, index, autoAdvance, isOverlayOpen, ordered.length]);

  // Keyboard shortcuts: ← / → to navigate, A–D / 1–4 to pick MCQ option
  useEffect(() => {
    if (isOverlayOpen || !item) return undefined;
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goToQuestion(indexRef.current + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goToQuestion(indexRef.current - 1);
      } else if (item.type === 'mcq' && !itemResponse?.checked) {
        const key = event.key.toLowerCase();
        const letterIdx = letters.findIndex((l) => l.toLowerCase() === key);
        const numIdx = ['1', '2', '3', '4', '5', '6'].indexOf(key);
        const pick = letterIdx >= 0 ? letterIdx : numIdx;
        if (pick >= 0 && pick < (cardItem?.options?.length || 0)) {
          event.preventDefault();
          chooseMcq(pick, cardItem.answer);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOverlayOpen, item, itemResponse?.checked, cardItem, goToQuestion, chooseMcq]);

  function checkTf() {
    if (!item || itemResponse?.checked || !canTap()) return;
    if (item.statements.some((_, i) => tfDraft[`${item.id}:${i}`] === undefined)) return;
    const results = item.statements.map((s, i) => tfDraft[`${item.id}:${i}`] === s.answer);
    const correct = results.every(Boolean);
    setAnswer(item.id, { checked: true, tf: { ...tfDraft }, correct });
    recordOutcome({ id: item.id, kind: 'truefalse', results, correct, railIndex: index });
    scheduleAutoAdvance(item, correct, index);
  }

  function checkShort() {
    if (!item || itemResponse?.checked || !canTap()) return;
    // Support Vietnamese comma decimal separator (e.g. "2,5" -> 2.5)
    const normalized = shortDraft.trim().replace(',', '.');
    const val = Number(normalized);
    if (!Number.isFinite(val)) return;
    const correct = val === item.answer;
    setAnswer(item.id, { checked: true, selected: val, correct });
    recordOutcome({ id: item.id, kind: 'short-items', correct, railIndex: index });
    scheduleAutoAdvance(item, correct, index);
  }

  function rateShort(understood) {
    if (!item || !canTap()) return;
    setAnswer(item.id, { revealed: true, selfRated: true, checked: true, correct: understood });
    recordOutcome({ id: item.id, kind: 'short-rate', correct: understood, railIndex: index });
    scheduleAutoAdvance(item, understood, index);
  }

  function performRestart(scope = 'filtered', { shuffleAfter = false } = {}) {
    const targetIds = new Set(filtered.map((q) => q.id));
    if (scope === 'all') {
      setAnswers({});
      setTfDraft({});
    } else {
      setAnswers((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !targetIds.has(id))));
      setTfDraft((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => {
        const sep = key.lastIndexOf(':');
        return !targetIds.has(sep >= 0 ? key.slice(0, sep) : key);
      })));
    }

    if (shuffleAfter) {
      const reordered = [...filtered];
      for (let i = reordered.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [reordered[i], reordered[j]] = [reordered[j], reordered[i]];
      }
      setCustomOrder(reordered.map((q) => q.id));
      setShuffleKey((k) => k + 1);
      optionShuffleRef.current = true;
      setOptionOrders((prev) => {
        const next = scope === 'all' ? {} : { ...prev };
        for (const question of reordered) {
          if (question.type === 'mcq') next[question.id] = shuffledIndices(question.options.length);
        }
        return next;
      });
      playShuffleWave(railGridRef.current, shuffleIconRef.current);
    } else {
      setCustomOrder(null);
      playResetWave(railGridRef.current, resetIconRef.current);
    }

    setPendingAdvance(null);
    setDirection(0);
    setIndex(0);
    setShortDraft('');
    streakRef.current = 0;
    setStreak(0);
    setLatestOutcome(null);
    setRestartOpen(false);
    setResetKey((k) => k + 1);
    setProgressPulse((k) => k + 1);
    setNavSeq((k) => k + 1);
    setResetNotice(
      shuffleAfter
        ? 'Đã làm lại và xáo trộn câu hỏi lẫn đáp án A/B/C/D.'
        : scope === 'all'
          ? 'Đã xóa toàn bộ bài làm — bắt đầu lại từ câu 1.'
          : 'Đã đặt lại bộ câu hiện tại — bắt đầu từ câu 1.',
    );
  }

  function handleRestartClick() {
    if (!canRestart) return;
    if (answered === 0) performRestart('filtered');
    else setRestartOpen(true);
  }

  function randomize() {
    const reordered = [...filtered];
    for (let i = reordered.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [reordered[i], reordered[j]] = [reordered[j], reordered[i]];
    }
    optionShuffleRef.current = true;
    setOptionOrders((prev) => {
      const next = { ...prev };
      for (const question of allQuestions) {
        if (question.type !== 'mcq' || answers[question.id]?.checked) continue;
        next[question.id] = shuffledIndices(question.options.length);
      }
      return next;
    });
    setPendingAdvance(null);
    setDirection(0);
    setShuffleKey((k) => k + 1);
    setCustomOrder(reordered.map((q) => q.id));
    setIndex(0);
    setShortDraft('');
    setProgressPulse((k) => k + 1);
    setNavSeq((k) => k + 1);
    playShuffleWave(railGridRef.current, shuffleIconRef.current);
  }

  const [reportReason, setReportReason] = useState('Sai đáp án');
  const [reportDetails, setReportDetails] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportSaving, setReportSaving] = useState(false);
  const [reportCooldownUntil, setReportCooldownUntil] = useState(0);
  const [reportCooldownLeft, setReportCooldownLeft] = useState(0);
  const [reportedIds, setReportedIds] = useState(() => {
    try {
      const value = JSON.parse(localStorage.getItem('ontap-hub-reported-questions-v1') || '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch { return {}; }
  });

  useEffect(() => {
    if (!reportCooldownUntil) return undefined;
    const tick = () => {
      const left = Math.max(0, Math.ceil((reportCooldownUntil - Date.now()) / 1000));
      setReportCooldownLeft(left);
      if (!left) setReportCooldownUntil(0);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [reportCooldownUntil]);

  async function submitReport() {
    if (!item || !onReportQuestion || !reportReady || reportCooldownLeft > 0) return;
    setReportSaving(true);
    setReportError('');
    try {
      await onReportQuestion(item, reportReason, reportDetails);
      setReportedIds((current) => {
        const next = { ...current, [item.id]: true };
        try { localStorage.setItem('ontap-hub-reported-questions-v1', JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
      setReportOpen(false);
      setReportDetails('');
    } catch (error) {
      const message = error.message || 'Chưa gửi được báo cáo.';
      setReportError(message);
      if (/quota|resource-exhausted|chưa phản hồi xác nhận|thời gian chờ/i.test(message)) setReportCooldownUntil(Date.now() + 60_000);
    } finally {
      setReportSaving(false);
    }
  }

  useEffect(() => {
    if (index > 0 && index > ordered.length - 1) setIndex(Math.max(0, ordered.length - 1));
  }, [ordered.length, index]);

  useEffect(() => {
    if (availableSubjects.includes(subject)) return;
    const next = availableSubjects[0] || '';
    setDirection(0);
    setSubject(next);
    setTopic('all');
    setIndex(0);
    setCustomOrder(null);
    if (next) onSubjectChange?.(next);
  }, [availableSubjects, subject, onSubjectChange]);

  const cardKey = item ? `${shuffleKey}-${resetKey}-${item.id}` : 'empty';

  return (
    <section className="practice-page" ref={scopeRef}>
      <div className="practice-topline">
        <button className="back-to-home" onClick={onExit}><ArrowLeft size={16} /> Về tổng quan</button>
        <div className="practice-topline-right">
          {streak >= 2 && (
            <motion.span key={streak} className={`streak-pill ${streak >= 5 ? 'is-hot' : ''}`} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={checkPopSpring}>
              <Flame size={14} /> {streak} liên tiếp
            </motion.span>
          )}
          <span className="eyebrow">KHO CÂU HỎI · {allQuestions.length} CÂU</span>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {updateVersion && (
          <motion.div className="practice-update-notice-shell" variants={noticeBannerVariants} initial="initial" animate="animate" exit="exit">
            <div className="practice-update-notice" role="status">
              <span className="practice-update-dot" />
              <div>
                <b>Có bản cập nhật đang chờ</b>
                <p>Hãy tiếp tục làm bài. Khi xong, chọn nút bên cạnh để tải nội dung mới.</p>
              </div>
              <button onClick={() => onApplyUpdate?.(updateVersion)}>Làm xong · cập nhật <ArrowRight size={14} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="practice-heading">
        <div>
          <span className="eyebrow">ÔN TẬP TRONG MỘT KHÔNG GIAN</span>
          <h1>Luyện tập<span className="period">.</span></h1>
          <p>Tiến độ trả lời được lưu tự động trên thiết bị này.</p>
        </div>
        <div className="shortcut-hint-row" aria-hidden="true">
          <span><kbd>A–D</kbd> chọn đáp án</span>
          <span><kbd>←</kbd> <kbd>→</kbd> đổi câu</span>
        </div>
      </div>

      {availableSubjects.length === 0 ? (
        <div className="practice-locked">
          <LockKeyhole size={26} />
          <h2>Kho câu hỏi đang khóa</h2>
          <p>Hiện chưa có môn học nào được mở. Quay lại sau hoặc liên hệ quản trị viên.</p>
          <button className="check-answer-button" onClick={onExit}><ArrowLeft size={15} /> Về tổng quan</button>
        </div>
      ) : (
        <>
          <div className="practice-controls">
            <label className="practice-select">
              <span>MÔN HỌC</span>
              <select value={subject} onChange={(e) => switchSubject(e.target.value)}>
                {availableSubjects.map((id) => (
                  <option key={id} value={id}>
                    {id === 'physicsExtra' ? subjectMeta[id].name : `${subjectMeta[id].name} 11`} · {allQuestions.filter((q) => q.subject === id).length} câu
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
            <label className="practice-select topic-select">
              <span>CHUYÊN ĐỀ</span>
              <select value={topic} onChange={(e) => switchTopic(e.target.value)}>
                <option value="all">Tất cả chuyên đề</option>
                {topicNames.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <ChevronDown size={15} />
            </label>
            <div className="practice-actions">
              <button type="button" className={`auto-advance-button ${autoAdvance ? 'is-on' : ''}`} aria-pressed={autoAdvance} onClick={toggleAutoAdvance}>
                <FastForward size={14} /> Tự chuyển: {autoAdvance ? 'Bật' : 'Tắt'}
              </button>
              <button type="button" className="restart-button" disabled={!canRestart} onClick={handleRestartClick}>
                <span className="restart-icon-wrap" ref={resetIconRef}><RotateCcw size={14} /></span> Làm lại
              </button>
              <button type="button" className="shuffle-button" onClick={randomize}>
                <span className="shuffle-icon-wrap" ref={shuffleIconRef}><Shuffle size={14} /></span> Xáo trộn
              </button>
            </div>
          </div>

          <div className="practice-types">
            {['all', 'mcq', 'truefalse', 'short'].map((t) => (
              <button key={t} type="button" className={kind === t ? 'active' : ''} onClick={() => switchKind(t)}>
                <span>{typeNames[t]}</span>
                <span className="practice-type-count">{t === 'all' ? topicQuestions.length : countByType[t]}</span>
              </button>
            ))}
          </div>

          <div className="practice-progress">
            <div>
              <span>{meta.name} · {kind === 'all' ? 'Hỗn hợp' : typeNames[kind]} · Đã làm {answered}/{filtered.length}</span>
              <b>{filtered.length ? <>Câu <RollingValue value={index + 1} direction={direction || 1} /> / {filtered.length}</> : '0 câu'}</b>
            </div>
            <div className="progress-track practice-progress-track">
              <i ref={ansBarRef} className="progress-answered-bar" />
              <i ref={posBarRef} className="progress-position-bar" />
              <span ref={sheenRef} className="progress-sheen" aria-hidden="true" />
            </div>
          </div>

          <AnimatePresence initial={false}>
            {resetNotice && (
              <motion.div key="reset-notice" className="practice-inline-notice-shell" variants={noticeBannerVariants} initial="initial" animate="animate" exit="exit">
                <div className="practice-inline-notice" role="status"><Check size={15} /><span>{resetNotice}</span></div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {isAllDone && (
              <motion.div key="complete-banner" className="practice-complete-shell" variants={noticeBannerVariants} initial="initial" animate="animate" exit="exit">
                <div className="practice-complete-banner" role="status">
                  <div className="complete-score-ring" style={{ '--score': `${accuracy}%` }}><span>{accuracy}%</span></div>
                  <div className="complete-copy">
                    <b>Hoàn thành bộ câu hỏi!</b>
                    <p>Bạn trả lời đúng <strong>{correctCount}/{filtered.length}</strong> câu trong {meta.name}{topic !== 'all' ? ` · ${topic}` : ''}.</p>
                  </div>
                  <div className="complete-actions">
                    <button type="button" className="outline-button" onClick={() => performRestart('filtered', { shuffleAfter: true })}><Shuffle size={14} /> Xáo trộn & làm lại</button>
                    <button type="button" className="primary-button" onClick={() => setRestartOpen(true)}><RotateCcw size={14} /> Làm lại</button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!item ? (
            <div className="practice-empty">
              <ListChecks size={27} />
              <h3>Không tìm thấy câu hỏi</h3>
              <p>Đổi môn học, loại câu hỏi hoặc chuyên đề để tiếp tục.</p>
            </div>
          ) : (
            <div className="practice-workspace">
              <QuestionRail
                ordered={ordered}
                answers={answers}
                index={index}
                answered={answered}
                filteredLength={filtered.length}
                subjectCount={subjectQuestions.length}
                metaName={meta.name}
                railFilter={railFilter}
                onRailFilter={setRailFilter}
                railGridRef={railGridRef}
                onGoTo={goToQuestion}
                wrongCount={filtered.filter((q) => (answers[q.id]?.checked || answers[q.id]?.selfRated) && !answers[q.id]?.correct).length}
                onRetryWrong={() => {
                  const wrongIds = filtered.filter((q) => (answers[q.id]?.checked || answers[q.id]?.selfRated) && !answers[q.id]?.correct).map((q) => q.id);
                  if (!wrongIds.length) return;
                  const wrongSet = new Set(wrongIds);
                  setAnswers((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !wrongSet.has(id))));
                  setTfDraft((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !wrongIds.some((id) => key.startsWith(`${id}:`)))));
                  setCustomOrder(wrongIds);
                  setRailFilter('all');
                  setIndex(0);
                  setShortDraft('');
                  setPendingAdvance(null);
                  setDirection(0);
                  setProgressPulse((k) => k + 1);
                  setNavSeq((k) => k + 1);
                  streakRef.current = 0;
                  setStreak(0);
                }}
              />

              <div className="question-stage" ref={stageRef}>
                <QuestionCard
                  key={cardKey}
                  item={cardItem}
                  itemResponse={itemResponse}
                  meta={meta}
                  index={index}
                  direction={direction}
                  tfDraft={tfDraft}
                  shortDraft={shortDraft}
                  isReported={Boolean(reportedIds[item.id])}
                  latestOutcome={latestOutcome}
                  onOpenReport={() => { setReportError(''); setReportReason('Sai đáp án'); setReportOpen(true); }}
                  onZoomFigure={setZoomFigure}
                  onChooseMcq={(optionIndex) => chooseMcq(optionIndex, cardItem?.answer)}
                  onSelectTf={(key, val) => setTfDraft((prev) => ({ ...prev, [key]: val }))}
                  onCheckTf={checkTf}
                  onChangeShort={setShortDraft}
                  onCheckShort={checkShort}
                  onRevealSample={() => setAnswer(item.id, { revealed: true })}
                  onRateShort={rateShort}
                />
                <QuestionNavBar
                  index={index}
                  total={ordered.length}
                  direction={direction}
                  pendingAdvance={pendingAdvance}
                  advanceBarRef={advanceBarRef}
                  onGoTo={goToQuestion}
                  onCancelAdvance={cancelAutoAdvance}
                />
              </div>
            </div>
          )}

          <AnimatePresence>
            {reportOpen && item && (
              <ModalPortal onClose={() => !reportSaving && setReportOpen(false)}>
                <motion.div className="modal-backdrop" variants={backdropMotion} initial="initial" animate="animate" exit="exit" onMouseDown={(event) => event.target === event.currentTarget && !reportSaving && setReportOpen(false)}>
                  <motion.form className="report-question-modal modal-card" variants={modalCardMotion} role="dialog" aria-modal="true" onSubmit={(event) => { event.preventDefault(); submitReport(); }}>
                    <div className="modal-heading">
                      <div>
                        <span className="eyebrow">GÓP Ý ĐỂ CÂU HỎI CHÍNH XÁC HƠN</span>
                        <h2>Báo cáo câu hỏi</h2>
                      </div>
                      <button type="button" className="modal-close" aria-label="Đóng" disabled={reportSaving} onClick={() => setReportOpen(false)}><X size={19} /></button>
                    </div>
                    <div className="report-question-context">
                      <b>{meta.name} · {item.topic}</b>
                      <p>{String(item.prompt || '').replace(/<[^>]*>/g, ' ').slice(0, 240)}</p>
                    </div>
                    <label>
                      Vấn đề
                      <select value={reportReason} onChange={(event) => setReportReason(event.target.value)}>
                        <option>Sai đáp án</option>
                        <option>Giải thích chưa đúng</option>
                        <option>Câu hỏi bị lỗi hoặc khó hiểu</option>
                        <option>Thiếu hình hoặc dữ kiện</option>
                        <option>Khác</option>
                      </select>
                    </label>
                    {reporterEmail
                      ? <div className="report-account-email"><span>Email phản hồi</span><b>{reporterEmail}</b></div>
                      : <div className="report-account-email guest"><span>Đang dùng với tư cách khách</span><b>Báo cáo sẽ không kèm email liên hệ.</b></div>}
                    <label>
                      Mô tả thêm
                      <textarea rows="3" maxLength="1200" value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} placeholder="Cho quản trị viên biết chi tiết để kiểm tra…" />
                    </label>
                    {!reportReady && <div className="auth-error"><Filter size={15} /><span>Chưa cấu hình dịch vụ gửi báo cáo.</span></div>}
                    {reportError && <div className="auth-error">{reportError}</div>}
                    <div className="form-actions">
                      <button type="button" className="cancel-button" disabled={reportSaving} onClick={() => setReportOpen(false)}>Hủy</button>
                      <button type="submit" className="primary-button" disabled={reportSaving || !reportReady || reportCooldownLeft > 0}>
                        <Flag size={15} />{reportSaving ? 'Đang gửi…' : reportCooldownLeft > 0 ? `Chờ ${reportCooldownLeft}s` : reportReady ? (reportViaEmail ? 'Gửi email' : 'Gửi báo cáo') : 'Chưa kết nối'}
                      </button>
                    </div>
                    <small className="report-privacy-note">Vui lòng không ghi thông tin cá nhân khác trong mô tả.</small>
                  </motion.form>
                </motion.div>
              </ModalPortal>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {restartOpen && (
              <ModalPortal onClose={() => setRestartOpen(false)}>
                <motion.div className="modal-backdrop" variants={backdropMotion} initial="initial" animate="animate" exit="exit" onMouseDown={(event) => event.target === event.currentTarget && setRestartOpen(false)}>
                  <motion.div className="restart-modal modal-card" variants={modalCardMotion} role="dialog" aria-modal="true" aria-labelledby="restart-modal-title">
                    <button type="button" className="modal-close" aria-label="Đóng" onClick={() => setRestartOpen(false)}><X size={18} /></button>
                    <div className="restart-modal-mark"><RotateCcw size={21} /></div>
                    <span className="eyebrow">XÁC NHẬN ĐẶT LẠI</span>
                    <h2 id="restart-modal-title">Làm lại từ đầu?</h2>
                    <p>Xóa <b>{answered}/{filtered.length}</b> câu đã trả lời trong bộ câu hiện tại ({meta.name}{topic !== 'all' ? ` · ${topic}` : ''}) và quay về câu 1.</p>
                    <div className="restart-modal-actions">
                      <button type="button" className="cancel-button" onClick={() => setRestartOpen(false)}>Hủy</button>
                      <button type="button" className="outline-button" onClick={() => performRestart('filtered', { shuffleAfter: true })}><Shuffle size={14} /> Xáo trộn & làm lại</button>
                      <button type="button" className="primary-button" onClick={() => performRestart('filtered')}><RotateCcw size={14} /> Làm lại bộ này</button>
                    </div>
                    {totalAnswered > answered && (
                      <button type="button" className="restart-all-link" onClick={() => performRestart('all')}>
                        Hoặc xóa toàn bộ {totalAnswered} câu đã làm ở tất cả môn
                      </button>
                    )}
                  </motion.div>
                </motion.div>
              </ModalPortal>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {zoomFigure && <FigureLightbox key="figure-lightbox" figure={zoomFigure} onClose={() => setZoomFigure(null)} />}
          </AnimatePresence>

          <div className="practice-origin">
            <Filter size={14} /> Tiến độ trả lời được lưu tự động trên thiết bị này; nội dung đề đồng bộ khi máy chủ được cấu hình.
          </div>
        </>
      )}
    </section>
  );
}
