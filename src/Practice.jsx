import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, FastForward, Filter, Flag, ListChecks, LockKeyhole, Maximize2, Pause, RotateCcw, Shuffle, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import katex from 'katex';
import 'katex/contrib/mhchem';
import 'katex/dist/katex.min.css';
import { Figure as ChemFigure } from './integrated/ChemFigures.tsx';
import { PhysicsFigure } from './integrated/PhysicsFigures.tsx';
import { PhysicsExtraFigure } from './integrated/PhysicsExtraFigures.tsx';
import bank from './data/questionBank.json';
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
  biology: { name: 'Sinh học', color: 'sage', label: 'Sinh học 11 · 136 câu' },
  physics: { name: 'Vật lý', color: 'blue', label: 'Vật lý 11 · 91 câu' },
  physicsExtra: { name: 'Vật lý làm thêm', color: 'teal', label: 'Vật lý làm thêm · 167 câu' },
  chemistry: { name: 'Hóa học', color: 'coral', label: 'Hóa học 11 · 90 câu' },
  informatics: { name: 'Tin học', color: 'violet', label: 'Tin học 11 · 40 câu' },
};
const typeNames = { all: 'Tất cả', mcq: 'Trắc nghiệm', truefalse: 'Đúng – Sai', short: 'Trả lời ngắn' };
const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Fisher–Yates: hoán vị các chỉ số 0..n-1 (dùng cho thứ tự đáp án). */
function shuffledIndices(n) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Thứ tự đáp án đang hiển thị của một câu: mảng chỉ số gốc, hoặc null nếu giữ nguyên
 * thứ tự như dữ liệu (chưa bấm "Xáo trộn" lần nào).
 * Chỉ áp dụng cho câu trắc nghiệm — Đúng/Sai và Trả lời ngắn giữ nguyên.
 */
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
  const parts = value.split(RICH_TOKEN_RE);
  return <span className={className}>{parts.map((part, index) => {
    if (!part) return null;
    if (part === '\n') return <br key={index} />;
    if (part.startsWith('{{')) return <span key={index} dangerouslySetInnerHTML={{ __html: tex(part.slice(2, -2), false, true) }} />;
    if (part.startsWith('$$')) return <span className="math-block" key={index} dangerouslySetInnerHTML={{ __html: tex(part.slice(2, -2), true) }} />;
    if (part.startsWith('$')) return <span key={index} dangerouslySetInnerHTML={{ __html: tex(part.slice(1, -1)) }} />;
    if (part.startsWith('**')) return <strong key={index}><RichText value={part.slice(2, -2)} /></strong>;
    return <span key={index}>{part}</span>;
  })}</span>;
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
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    const prevRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevRootOverflow;
    };
  }, [onClose]);

  return (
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
  );
}

function QuestionCard({
  item,
  itemResponse,
  meta,
  index,
  direction,
  tfDraft,
  shortDraft,
  isReported,
  latestOutcome,
  onOpenReport,
  onZoomFigure,
  onChooseMcq,
  onSelectTf,
  onCheckTf,
  onChangeShort,
  onCheckShort,
  onRevealSample,
  onRateShort,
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
    // Run only when this question card mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /*
   * Dọn `transform`/`will-change` do hiệu ứng trượt để lại.
   * Nếu không dọn, trình duyệt có thể giữ thẻ câu ở trạng thái "layer" và vẽ lại toàn bộ
   * chữ ở nửa pixel → đúng hiện tượng "chuyển câu xong thì chữ mờ".
   */
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return undefined;
    // Hai mốc: ngay sau khi hiệu ứng trượt kết thúc (0.22s) và mốc dự phòng muộn hơn
    // cho máy chậm — nếu khung hình cuối bị trễ, transform vẫn được dọn sạch.
    const early = window.setTimeout(() => clearMotionStyle(el), 300);
    const late = window.setTimeout(() => clearMotionStyle(el), 900);
    return () => {
      window.clearTimeout(early);
      window.clearTimeout(late);
    };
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
          <button
            className={`report-question-button ${isReported ? 'reported' : ''}`}
            disabled={isReported}
            onClick={onOpenReport}
            title="Báo cáo câu hỏi sai hoặc có lỗi"
          >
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
                key={i}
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
                  <motion.span
                    className="option-state-icon is-right"
                    initial={animateBadge ? { scale: 0, rotate: -26, opacity: 0 } : false}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={checkPopSpring}
                  >
                    <Check size={17} />
                  </motion.span>
                )}
                {revealed && selected && !right && (
                  <motion.span
                    className="option-state-icon is-wrong"
                    initial={animateBadge ? { scale: 0, rotate: 24, opacity: 0 } : false}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={checkPopSpring}
                  >
                    <X size={16} />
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
                  <button type="button" disabled={revealed} className={selected === true ? 'chosen' : ''} onClick={() => onSelectTf(key, true)}>
                    <span>Đúng</span>
                  </button>
                  <button type="button" disabled={revealed} className={selected === false ? 'chosen' : ''} onClick={() => onSelectTf(key, false)}>
                    <span>Sai</span>
                  </button>
                </div>
                <AnimatePresence initial={false}>
                  {revealed && (
                    <motion.div className="statement-explanation-shell" variants={statementExplanationVariants} initial="initial" animate="animate" exit="exit">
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
            <button
              type="button"
              className={`check-answer-button ${allTfChosen ? 'is-ready' : ''}`}
              disabled={!allTfChosen}
              onClick={onCheckTf}
            >
              Kiểm tra câu trả lời <ArrowRight size={15} />
            </button>
          )}
        </div>
      )}

      {item.type === 'short' && item.items?.length > 0 && (
        <div className="short-items">
          <p className="short-instruction">Chọn số lượng nhận định đúng/sai theo yêu cầu trong đề.</p>
          {item.items.map((entry, i) => (
            <div key={i} className={`short-item ${itemResponse?.checked ? (entry.isTarget ? 'is-target' : 'not-target') : ''}`}>
              <span>{i + 1}</span>
              <RichText value={entry.text} raw={item.rawHtml} />
              {itemResponse?.checked && <small>{entry.isTarget ? '✓ Tính vào đáp án' : 'Không tính'} · {entry.note}</small>}
            </div>
          ))}
          <div className="short-entry">
            <label>Số đáp án</label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              max={item.maxChoices || 99}
              value={itemResponse?.checked ? itemResponse.selected : shortDraft}
              disabled={itemResponse?.checked}
              onChange={(e) => onChangeShort(e.target.value)}
              placeholder="Nhập số"
            />
            {!itemResponse?.checked && (
              <button
                type="button"
                className="check-answer-button"
                disabled={shortDraft === ''}
                onClick={onCheckShort}
              >
                Kiểm tra <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      )}

      {item.type === 'short' && !item.items?.length && (
        <div className="sample-answer">
          <p>Hãy tự trả lời trước, sau đó mở đáp án tham khảo.</p>
          {/*
            * Trước đây bọc `AnimatePresence mode="wait"`: nút "Xem đáp án" phải chạy xong
            * hiệu ứng thoát (0.12s) rồi mới tới đáp án vào (0.22s) → giữa hai trạng thái
            * luôn có một khoảng trống, mắt thấy như "nháy". Giờ đổi trạng thái ngay và
            * chỉ fade nhẹ phần đáp án bằng CSS.
            */}
          {itemResponse?.revealed ? (
            <div className="sample-answer-shell sample-answer-appear">
              <div className="sample-answer-text">
                <b>Đáp án tham khảo</b>
                <RichText value={item.sampleAnswer || ''} raw={item.rawHtml} />
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="check-answer-button"
              onClick={onRevealSample}
            >
              Xem đáp án <ArrowRight size={15} />
            </button>
          )}
        </div>
      )}

      <AnimatePresence initial={false}>
        {itemResponse?.checked && (
          <motion.div
            key={`feedback-${item.id}`}
            className="answer-feedback-shell"
            variants={drawerVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <div className={`answer-feedback ${itemResponse.correct ? 'success' : 'miss'}`}>
              <div className="answer-feedback-head">
                <strong>
                  {item.type === 'short' && !item.items?.length
                    ? (itemResponse.correct ? 'Mình đã nắm được.' : 'Đánh dấu để ôn lại nhé.')
                    : (itemResponse.correct ? 'Chính xác rồi!' : 'Cùng xem lại nhé.')}
                </strong>
                {itemResponse.correct && (
                  <motion.span
                    className="feedback-spark-mark"
                    aria-hidden="true"
                    initial={isFreshOutcome ? { scale: 0, rotate: -45 } : false}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={checkPopSpring}
                  >
                    ✳
                  </motion.span>
                )}
              </div>
              {item.type === 'short' && item.items?.length > 0 && <span>Đáp án: {item.answer}</span>}
              {item.explanation && <div><b>Giải thích</b><RichText value={item.explanation} raw={item.rawHtml} /></div>}
              {item.explanationFigure && (
                <QuestionFigure
                  figure={item.explanationFigure}
                  compact
                  correct={Boolean(item.explanationFigure.id?.startsWith?.('graph:'))}
                  onZoom={onZoomFigure}
                />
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

const QuestionNavBar = memo(function QuestionNavBar({
  index,
  total,
  direction,
  pendingAdvance,
  advanceBarRef,
  onGoTo,
  onCancelAdvance,
}) {
  return (
    <div className="question-nav-dock">
      <AnimatePresence initial={false}>
        {pendingAdvance && (
          <motion.div
            key={`adv-${pendingAdvance.seq}`}
            className={`auto-advance-bar ${pendingAdvance.correct ? 'is-fast' : 'is-slow'}`}
            variants={noticeBannerVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="status"
          >
            <div className="auto-advance-copy">
              <span>
                {pendingAdvance.correct
                  ? 'Chính xác · tự chuyển nhanh sang câu tiếp…'
                  : 'Chưa đúng · đọc giải thích, sắp chuyển chậm…'}
              </span>
              <button type="button" className="auto-advance-hold" onClick={onCancelAdvance}>
                <Pause size={12} /> Giữ lại
              </button>
            </div>
            <div className="auto-advance-track" aria-hidden="true">
              <i ref={advanceBarRef} />
            </div>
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
  ordered,
  answers,
  index,
  answered,
  filteredLength,
  subjectCount,
  metaName,
  railGridRef,
  onGoTo,
}) {
  return (
    <aside className="question-rail">
      <div className="rail-head">
        <span>DANH SÁCH CÂU</span>
        <small><RollingValue value={answered} direction={1} />/{filteredLength} đã làm</small>
      </div>
      <div className="question-index-grid" ref={railGridRef}>
        {ordered.map((q, i) => {
          const qAns = answers[q.id];
          const statusClass = qAns?.checked || qAns?.selfRated ? (qAns.correct ? 'correct' : 'incorrect') : '';
          const isCurrent = i === index;
          return (
            <button
              key={q.id}
              type="button"
              className={`${isCurrent ? 'current' : ''} ${statusClass}`}
              onClick={() => onGoTo(i)}
            >
              <span className="rail-num">{i + 1}</span>
            </button>
          );
        })}
      </div>
      <div className="rail-key">
        <span><i className="key-current" />Đang làm</span>
        <span><i className="key-right" />Đúng</span>
        <span><i className="key-wrong" />Sai</span>
      </div>
      <div className="rail-count">
        <Sparkles size={15} />
        <span><b>{subjectCount}</b> câu trong {metaName}</span>
      </div>
    </aside>
  );
});

export default function PracticePage({ initialSubject = 'biology', initialType = 'all', allowedSubjects = ['biology', 'physics', 'physicsExtra', 'chemistry', 'informatics'], questionOverrides = [], lessonQuestions = [], onReportQuestion, reportReady = true, reportViaEmail = false, reporterEmail = '', updateVersion = '', onApplyUpdate, onExit, onSubjectChange }) {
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

  const [subject, setSubject] = useState(() => availableSubjects.includes(initialSubject) ? initialSubject : availableSubjects[0] || '');
  const [kind, setKind] = useState(initialType);
  const [topic, setTopic] = useState('all');
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [shuffleKey, setShuffleKey] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [restartOpen, setRestartOpen] = useState(false);
  const [resetNotice, setResetNotice] = useState('');
  const [zoomFigure, setZoomFigure] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTO_ADVANCE_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [pendingAdvance, setPendingAdvance] = useState(null);
  const [navSeq, setNavSeq] = useState(0);
  const [progressPulse, setProgressPulse] = useState(0);
  const [latestOutcome, setLatestOutcome] = useState(null);
  const [streak, setStreak] = useState(0);
  const streakRef = useRef(0);
  const [answers, setAnswers] = useState({});
  const [tfDraft, setTfDraft] = useState({});
  const [shortDraft, setShortDraft] = useState('');
  const [customOrder, setCustomOrder] = useState(null);
  // Thứ tự đáp án ABCD đã xáo trộn cho từng câu (id → mảng chỉ số gốc).
  const [optionOrders, setOptionOrders] = useState({});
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

  const meta = subjectMeta[subject] || { name: 'Không có môn đang mở', color: 'gray', url: '#' };
  const subjectQuestions = useMemo(
    () => (availableSubjects.includes(subject) ? allQuestions.filter((q) => q.subject === subject) : []),
    [availableSubjects, allQuestions, subject],
  );
  const topicNames = useMemo(
    () => [...new Set(subjectQuestions.map((q) => q.topic))],
    [subjectQuestions],
  );
  const filtered = useMemo(
    () => subjectQuestions.filter((q) => (kind === 'all' || q.type === kind) && (topic === 'all' || q.topic === topic)),
    [subjectQuestions, kind, topic],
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
  const totalAnswered = useMemo(
    () => Object.values(answers).filter((entry) => entry?.checked || entry?.selfRated).length,
    [answers],
  );
  const isAllDone = filtered.length > 0 && answered === filtered.length;
  const accuracy = filtered.length ? Math.round((correctCount / filtered.length) * 100) : 0;
  const canRestart = answered > 0 || index > 0 || customOrder !== null;
  const countByType = useMemo(() => {
    const counts = { mcq: 0, truefalse: 0, short: 0 };
    for (const q of subjectQuestions) {
      if (q.type in counts) counts[q.type] += 1;
    }
    return counts;
  }, [subjectQuestions]);

  const ordered = useMemo(() => {
    if (!customOrder) return filtered;
    const byId = new Map(filtered.map((q) => [q.id, q]));
    return customOrder.map((id) => byId.get(id)).filter(Boolean);
  }, [customOrder, filtered]);
  const item = ordered[index];
  const itemResponse = item ? answers[item.id] : null;
  const cardOrder = optionOrderFor(optionOrders, item);
  /*
   * Bản sao của câu hỏi với đáp án đã xáo trộn: `answer` được ánh xạ lại theo vị trí
   * hiển thị nên mọi so sánh đúng/sai, hiệu ứng và nhãn A/B/C/D vẫn khớp.
   */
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
  useRailAutoScroll(railGridRef, index, `${filterSignature}:${shuffleKey}:${resetKey}`);
  useIdleQuestionPrefetch(ordered, index, prewarmRichText);

  // Câu trắc nghiệm mở lần đầu sau khi bật xáo trộn → tạo thứ tự đáp án cho câu đó.
  useEffect(() => {
    if (!optionShuffleRef.current || !item || item.type !== 'mcq') return;
    setOptionOrders((prev) => (prev[item.id] ? prev : { ...prev, [item.id]: shuffledIndices(item.options.length) }));
  }, [item]);

  const cancelAutoAdvance = useCallback(() => {
    setPendingAdvance(null);
  }, []);

  useEffect(() => {
    if (isOverlayOpen) setPendingAdvance(null);
  }, [isOverlayOpen]);

  useEffect(() => {
    if (!resetNotice) return undefined;
    const timer = window.setTimeout(() => setResetNotice(''), 2600);
    return () => window.clearTimeout(timer);
  }, [resetNotice]);

  useEffect(() => {
    if (prevFilterSignatureRef.current === filterSignature) return undefined;
    prevFilterSignatureRef.current = filterSignature;
    const wave = playRailRefreshWave(railGridRef.current);
    return () => { wave?.kill(); };
  }, [filterSignature]);

  function toggleAutoAdvance() {
    setAutoAdvance((prev) => {
      const next = !prev;
      try { localStorage.setItem(AUTO_ADVANCE_KEY, next ? '1' : '0'); } catch {}
      if (!next) setPendingAdvance(null);
      return next;
    });
  }

  function scheduleAutoAdvance(question, isCorrect, currentIndex) {
    if (!autoAdvance || !question || isOverlayOpen || currentIndex >= ordered.length - 1) return;
    const hasRichExplanation = Boolean(question.explanationFigure) || (typeof question.explanation === 'string' && question.explanation.length > 140);
    const durationMs = isCorrect
      ? AUTO_ADVANCE_FAST_MS
      : (hasRichExplanation ? AUTO_ADVANCE_SLOW_LONG_MS : AUTO_ADVANCE_SLOW_MS);
    setPendingAdvance({
      id: question.id,
      targetIndex: currentIndex + 1,
      correct: isCorrect,
      durationMs,
      seq: ++advanceSeqRef.current,
    });
  }

  function recordOutcome(payload) {
    const seq = ++outcomeSeqRef.current;
    setLatestOutcome({ ...payload, seq });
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

  function setAnswer(id, value) { setAnswers((prev) => ({ ...prev, [id]: { ...prev[id], ...value } })); }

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

  useAutoAdvance({
    pending: pendingAdvance,
    barRef: advanceBarRef,
    paused: isOverlayOpen,
    onAdvance: goToQuestion,
    onCancel: cancelAutoAdvance,
  });

  useHorizontalSwipe(stageRef, {
    enabled: !isOverlayOpen && ordered.length > 1,
    onPrev: () => goToQuestion(indexRef.current - 1),
    onNext: () => goToQuestion(indexRef.current + 1),
  });

  function chooseMcq(optionIndex, answerIndex = item?.answer) {
    if (!item || itemResponse?.checked || !canTap()) return;
    // answerIndex đã quy về vị trí hiển thị (đáp án có thể đã bị xáo trộn).
    const correct = optionIndex === answerIndex;
    setAnswer(item.id, { checked: true, selected: optionIndex, correct });
    recordOutcome({ id: item.id, kind: 'mcq', selected: optionIndex, answer: answerIndex, correct, railIndex: index });
    scheduleAutoAdvance(item, correct, index);
  }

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
    const val = Number(shortDraft);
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
    if (scope === 'all') {
      setAnswers({});
      setTfDraft({});
    } else {
      const targetIds = new Set(filtered.map((q) => q.id));
      setAnswers((prev) => {
        const next = {};
        for (const [id, entry] of Object.entries(prev)) {
          if (!targetIds.has(id)) next[id] = entry;
        }
        return next;
      });
      setTfDraft((prev) => {
        const next = {};
        for (const [key, val] of Object.entries(prev)) {
          const sep = key.lastIndexOf(':');
          const questionId = sep >= 0 ? key.slice(0, sep) : key;
          if (!targetIds.has(questionId)) next[key] = val;
        }
        return next;
      });
    }

    if (shuffleAfter) {
      const reordered = [...filtered];
      for (let i = reordered.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [reordered[i], reordered[j]] = [reordered[j], reordered[i]];
      }
      setCustomOrder(reordered.map((q) => q.id));
      setShuffleKey((k) => k + 1);
      // Bài làm vừa được xoá nên xáo trộn lại thứ tự đáp án của mọi câu cũng an toàn.
      optionShuffleRef.current = true;
      setOptionOrders(() => {
        const next = {};
        for (const question of reordered) {
          if (question.type !== 'mcq') continue;
          next[question.id] = shuffledIndices(question.options.length);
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
        ? 'Đã làm lại và xáo trộn câu hỏi lẫn thứ tự đáp án — bắt đầu từ câu 1.'
        : scope === 'all'
          ? 'Đã xóa toàn bộ bài làm — bắt đầu lại từ câu 1.'
          : 'Đã đặt lại bộ câu hiện tại — bắt đầu từ câu 1.',
    );
  }

  function handleRestartClick() {
    if (!canRestart) return;
    if (answered === 0) {
      performRestart('filtered');
      return;
    }
    setRestartOpen(true);
  }

  function randomize() {
    // stable seeded order stored on this session; a refresh returns to the source order
    const reordered = [...filtered];
    for (let i = reordered.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [reordered[i], reordered[j]] = [reordered[j], reordered[i]];
    }
    /*
     * Xáo trộn cả thứ tự đáp án ABCD của câu trắc nghiệm.
     * Câu đã làm thì giữ nguyên thứ tự cũ — nếu đổi, chỉ số `selected` đã lưu sẽ trỏ
     * sang một đáp án khác và hiện sai dấu đúng/sai.
     */
    optionShuffleRef.current = true;
    setOptionOrders((prev) => {
      const next = { ...prev };
      /*
       * Tạo sẵn thứ tự cho TOÀN BỘ ngân hàng (không chỉ bộ đang lọc) để lúc chuyển
       * sang câu khác / đổi bộ lọc không phải sinh thứ tự sau khi đã vẽ — nếu sinh
       * muộn, người dùng sẽ thấy các đáp án nhảy sang vị trí mới ngay trước mắt.
       */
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
  const [reportedIds, setReportedIds] = useState(() => { try { const value = JSON.parse(localStorage.getItem('ontap-hub-reported-questions-v1') || '{}'); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; } catch { return {}; } });

  useEffect(() => {
    if (!reportCooldownUntil) return;
    const tick = () => { const left = Math.max(0, Math.ceil((reportCooldownUntil - Date.now()) / 1000)); setReportCooldownLeft(left); if (!left) setReportCooldownUntil(0); };
    tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer);
  }, [reportCooldownUntil]);

  async function submitReport() {
    if (!item || !onReportQuestion || !reportReady || reportCooldownLeft > 0) return;
    setReportSaving(true); setReportError('');
    try {
      await onReportQuestion(item, reportReason, reportDetails);
      setReportedIds((current) => { const next = { ...current, [item.id]: true }; try { localStorage.setItem('ontap-hub-reported-questions-v1', JSON.stringify(next)); } catch {} return next; });
      setReportOpen(false); setReportDetails('');
    } catch (error) {
      const message = error.message || 'Chưa gửi được báo cáo.';
      setReportError(message);
      if (/quota|resource-exhausted|chưa phản hồi xác nhận|thời gian chờ/i.test(message)) setReportCooldownUntil(Date.now() + 60_000);
    } finally { setReportSaving(false); }
  }

  // Nếu danh sách câu co lại (đổi bộ lọc, câu bị tạm đóng từ quản trị) thì kéo chỉ số
  // về câu cuối còn tồn tại, tránh rơi vào trạng thái "Không tìm thấy câu hỏi" oan.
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
        <button className="back-to-home" onClick={onExit}><ArrowLeft size={15} /> Về tổng quan</button>
        <span className="eyebrow">KHO CÂU HỎI TÍCH HỢP · {allQuestions.length} CÂU</span>
      </div>

      <AnimatePresence initial={false}>
        {updateVersion && (
          <motion.div className="practice-update-notice-shell" variants={noticeBannerVariants} initial="initial" animate="animate" exit="exit">
            <div className="practice-update-notice" role="status">
              <span className="practice-update-dot" />
              <div>
                <b>Có bản cập nhật đang chờ</b>
                <p>Hãy tiếp tục làm bài. Khi đã làm xong, chọn nút bên cạnh để tải nội dung mới; nếu bạn rời bài, trang sẽ tự cập nhật.</p>
              </div>
              <button onClick={() => onApplyUpdate?.(updateVersion)}>Làm xong · cập nhật <ArrowRight size={14} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="practice-heading">
        <div>
          <span className="eyebrow section-eyebrow">ÔN TẬP TRONG MỘT KHÔNG GIAN</span>
          <h1>Luyện tập<span className="period">.</span></h1>
          <p>Toàn bộ câu hỏi và lời giải từ các môn học đang mở.</p>
        </div>
      </div>

      {availableSubjects.length === 0 ? (
        <div className="practice-locked">
          <span><LockKeyhole size={24} /></span>
          <h2>Kho câu hỏi đang khóa</h2>
          <p>Hiện chưa có môn học nào được mở. Quay lại sau hoặc liên hệ quản trị viên.</p>
          <button className="check-answer-button" onClick={onExit}><ArrowLeft size={15} /> Về tổng quan</button>
        </div>
      ) : <>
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
            <button
              type="button"
              className={`auto-advance-button ${autoAdvance ? 'is-on' : ''}`}
              aria-pressed={autoAdvance}
              onClick={toggleAutoAdvance}
              title="Bật/tắt tự chuyển câu (trả lời đúng chuyển nhanh, sai chuyển chậm)"
            >
              <FastForward size={14} /> Tự chuyển: {autoAdvance ? 'Bật' : 'Tắt'}
            </button>
            <button
              type="button"
              className="restart-button"
              disabled={!canRestart}
              onClick={handleRestartClick}
              title="Xóa bài làm hiện tại và quay về câu 1"
            >
              <span className="restart-icon-wrap" ref={resetIconRef}><RotateCcw size={14} /></span> Làm lại từ đầu
            </button>
            <button type="button" className="shuffle-button" onClick={randomize} title="Xáo trộn thứ tự câu hỏi và đáp án A/B/C/D">
              <span className="shuffle-icon-wrap" ref={shuffleIconRef}><Shuffle size={15} /></span> Xáo trộn
            </button>
          </div>
        </div>

        <div className="practice-types">
          {['all', 'mcq', 'truefalse', 'short'].map((t) => (
            <button key={t} type="button" className={kind === t ? 'active' : ''} onClick={() => switchKind(t)}>
              <span className="practice-type-label">{typeNames[t]}</span>
              <span className="practice-type-count">{t === 'all' ? subjectQuestions.length : countByType[t]}</span>
            </button>
          ))}
        </div>

        <div className="practice-progress">
          <div>
            <span className="practice-progress-label">
              {meta.name} · {kind === 'all' ? 'Hỗn hợp' : typeNames[kind]}
            </span>
            <b>
              {filtered.length ? (
                <>Câu <RollingValue value={index + 1} direction={direction || 1} /> / {filtered.length}</>
              ) : '0 câu'}
            </b>
          </div>
          <div className="progress-track practice-progress-track">
            <i ref={ansBarRef} className="progress-answered-bar" />
            <i ref={posBarRef} className="progress-position-bar" />
            <span ref={sheenRef} className="progress-sheen" aria-hidden="true" />
          </div>
        </div>

        <AnimatePresence initial={false}>
          {resetNotice && (
            <motion.div
              key="reset-notice"
              className="practice-inline-notice-shell"
              variants={noticeBannerVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <div className="practice-inline-notice" role="status">
                <Check size={14} />
                <span>{resetNotice}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {isAllDone && (
            <motion.div
              key="complete-banner"
              className="practice-complete-shell"
              variants={noticeBannerVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <div className="practice-complete-banner" role="status">
                <div className="complete-score-ring" style={{ '--score': `${accuracy}%` }}>
                  <span>{accuracy}%</span>
                </div>
                <div className="complete-copy">
                  <b>Hoàn thành bộ câu hỏi!</b>
                  <p>
                    Bạn trả lời đúng <strong>{correctCount}/{filtered.length}</strong> câu trong {meta.name}
                    {topic !== 'all' ? ` · ${topic}` : ''}. Bạn có thể xem lại lời giải bên dưới hoặc bắt đầu lại từ đầu.
                  </p>
                </div>
                <div className="complete-actions">
                  <button type="button" className="outline-button" onClick={() => performRestart('filtered', { shuffleAfter: true })}>
                    <Shuffle size={14} /> Xáo trộn & làm lại
                  </button>
                  <button type="button" className="primary-button" onClick={() => setRestartOpen(true)}>
                    <RotateCcw size={14} /> Làm lại từ đầu
                  </button>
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
              railGridRef={railGridRef}
              onGoTo={goToQuestion}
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
            <motion.div
              key="report-backdrop"
              className="modal-backdrop practice-modal-backdrop"
              variants={backdropMotion}
              initial="initial"
              animate="animate"
              exit="exit"
              onMouseDown={(event) => event.target === event.currentTarget && !reportSaving && setReportOpen(false)}
            >
              <motion.form
                className="report-question-modal modal-card practice-modal-card"
                variants={modalCardMotion}
                onSubmit={(event) => { event.preventDefault(); submitReport(); }}
              >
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
                  ? <div className="report-account-email"><span>Email phản hồi từ tài khoản đang đăng nhập</span><b>{reporterEmail}</b></div>
                  : <div className="report-account-email guest"><span>Bạn đang dùng với tư cách khách</span><b>Báo cáo sẽ không kèm email liên hệ. Đăng nhập để admin có thể phản hồi.</b></div>}
                <label>
                  Mô tả thêm
                  <textarea rows="3" maxLength="1200" value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} placeholder="Cho quản trị viên biết chi tiết để kiểm tra…" />
                </label>
                {!reportReady && <div className="auth-error"><Filter size={15} /><span>Chưa cấu hình dịch vụ gửi báo cáo. Cần bật EmailJS hoặc Firebase Database; nội dung chưa được gửi.</span></div>}
                {reportError && <div className="auth-error">{reportError}</div>}
                <div className="form-actions">
                  <button type="button" className="cancel-button" disabled={reportSaving} onClick={() => setReportOpen(false)}>Hủy</button>
                  <button type="submit" className="primary-button" disabled={reportSaving || !reportReady || reportCooldownLeft > 0}>
                    <Flag size={15} />{reportSaving ? 'Đang gửi…' : reportCooldownLeft > 0 ? `Chờ ${reportCooldownLeft}s` : reportReady ? (reportViaEmail ? 'Gửi email cho admin' : 'Gửi báo cáo') : 'Chưa kết nối'}
                  </button>
                </div>
                <small className="report-privacy-note">{reporterEmail ? 'Email tài khoản chỉ được gửi kèm báo cáo cho admin để phản hồi.' : 'Báo cáo gửi ẩn danh vì bạn chưa đăng nhập.'} Vui lòng không ghi thông tin cá nhân khác trong mô tả.</small>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {restartOpen && (
            <motion.div
              key="restart-backdrop"
              className="modal-backdrop practice-modal-backdrop"
              variants={backdropMotion}
              initial="initial"
              animate="animate"
              exit="exit"
              onMouseDown={(event) => event.target === event.currentTarget && setRestartOpen(false)}
            >
              <motion.div
                className="restart-modal modal-card practice-modal-card"
                variants={modalCardMotion}
                role="dialog"
                aria-modal="true"
                aria-labelledby="restart-modal-title"
              >
                <button type="button" className="modal-close" aria-label="Đóng" onClick={() => setRestartOpen(false)}><X size={18} /></button>
                <div className="restart-modal-mark"><RotateCcw size={21} /></div>
                <span className="eyebrow">XÁC NHẬN ĐẶT LẠI</span>
                <h2 id="restart-modal-title">Làm lại từ đầu?</h2>
                <p>
                  Xóa <b>{answered}/{filtered.length}</b> câu đã trả lời trong bộ câu hiện tại
                  ({meta.name}{topic !== 'all' ? ` · ${topic}` : ''}{kind !== 'all' ? ` · ${typeNames[kind]}` : ''}) và quay về câu 1.
                </p>
                <div className="restart-modal-actions">
                  <button type="button" className="cancel-button" onClick={() => setRestartOpen(false)}>Hủy</button>
                  <button type="button" className="outline-button" onClick={() => performRestart('filtered', { shuffleAfter: true })}>
                    <Shuffle size={14} /> Xáo trộn & làm lại
                  </button>
                  <button type="button" className="primary-button" onClick={() => performRestart('filtered')}>
                    <RotateCcw size={14} /> Làm lại bộ này
                  </button>
                </div>
                {totalAnswered > answered && (
                  <button type="button" className="restart-all-link" onClick={() => performRestart('all')}>
                    Hoặc xóa toàn bộ {totalAnswered} câu đã làm ở tất cả môn & chuyên đề
                  </button>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {zoomFigure && <FigureLightbox key="figure-lightbox" figure={zoomFigure} onClose={() => setZoomFigure(null)} />}
        </AnimatePresence>

        <div className="practice-origin"><Filter size={14} /> Câu hỏi, đáp án và lời giải được đồng bộ khi máy chủ được cấu hình; tiến độ luyện tập lưu trên thiết bị này.</div>
      </>}
    </section>
  );
}
