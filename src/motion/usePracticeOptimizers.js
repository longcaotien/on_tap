import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { isCompactTouchDevice } from './practice.jsx';
import { pageScrollTop, scrollPageTo, snapPageScrollAfterSettle } from '../utils/pageScroll.js';

/*
 * Các bộ xử lý mượt & tối ưu cho màn hình Luyện tập:
 *  - useAutoAdvance: đếm ngược chuyển câu tự động (đúng nhanh / sai chậm) dùng GPU scaleX.
 *  - useQuestionScrollAnchor: neo vị trí cuộn về đúng đỉnh thẻ câu hỏi, chống lỗi nhảy lên trên.
 *  - useIdleQuestionPrefetch: nạp trước KaTeX + ảnh câu kế tiếp/trước trong lúc rảnh (0ms đổi câu).
 *  - useHorizontalSwipe: vuốt trái/phải chuyển câu trên mobile (passive, không cản cuộn dọc).
 *  - useTapGuard: chống chạm đúp vô tình làm bỏ qua câu kế tiếp trên màn hình cảm ứng.
 */

const prefetchedUrls = new Set();

function scheduleIdle(cb) {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(cb, { timeout: 600 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(cb, 160);
  return () => window.clearTimeout(id);
}

function extractImageUrls(question) {
  const urls = [];
  const collect = (fig) => {
    if (!fig) return;
    if (fig.kind === 'image' && fig.url) urls.push(fig.url);
    if (fig.kind === 'biology' && fig.html) {
      const regex = /src=["']([^"']+)["']/gi;
      let match;
      while ((match = regex.exec(fig.html)) !== null) {
        if (match[1]) urls.push(match[1]);
      }
    }
  };
  collect(question?.figure);
  collect(question?.explanationFigure);
  return urls;
}

/**
 * Nạp trước công thức KaTeX và hình ảnh của câu kề bên khi CPU rảnh.
 * Không block tương tác chạm và không tạo re-render.
 */
export function useIdleQuestionPrefetch(ordered, index, prewarmText) {
  useEffect(() => {
    if (!ordered?.length || document.hidden) return undefined;
    const cancel = scheduleIdle(() => {
      if (document.hidden) return;
      // Trên điện thoại chỉ nạp trước 1 câu kế: KaTeX + ảnh của 3 câu cùng lúc là quá
      // nặng cho main thread, dễ đúng lúc người dùng vừa bấm đáp án → thấy "khựng".
      const neighbors = isCompactTouchDevice()
        ? [ordered[index + 1]].filter(Boolean)
        : [ordered[index + 1], ordered[index + 2], ordered[index - 1]].filter(Boolean);
      for (const q of neighbors) {
        if (prewarmText && !q.rawHtml) {
          prewarmText(q.prompt);
          if (Array.isArray(q.options)) {
            for (const opt of q.options) {
              if (typeof opt === 'string' && !opt.startsWith('@')) prewarmText(opt);
            }
          }
          if (Array.isArray(q.statements)) {
            for (const st of q.statements) {
              prewarmText(st.text);
              prewarmText(st.explanation);
            }
          }
          if (Array.isArray(q.items)) {
            for (const it of q.items) prewarmText(it.text);
          }
          prewarmText(q.explanation);
          prewarmText(q.sampleAnswer);
        }

        const urls = extractImageUrls(q);
        for (const url of urls) {
          if (prefetchedUrls.has(url)) continue;
          prefetchedUrls.add(url);
          const img = new Image();
          img.decoding = 'async';
          img.src = url;
          if (typeof img.decode === 'function') {
            img.decode().catch(() => {});
          }
        }
      }
    });
    return cancel;
  }, [ordered, index, prewarmText]);
}

/**
 * Neo vị trí cuộn về đúng đỉnh thẻ câu hỏi sau mỗi lần chuyển câu.
 * Khắc phục dứt điểm hiện tượng bấm "Câu tiếp" bị nhảy lên phần đầu trang / thanh số câu.
 */
export function useQuestionScrollAnchor(stageRef, navSeq) {
  const lastSeqRef = useRef(navSeq);
  const cleanupSnapRef = useRef(null);
  useLayoutEffect(() => {
    if (navSeq === lastSeqRef.current) return undefined;
    lastSeqRef.current = navSeq;
    const raf = window.requestAnimationFrame(() => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const compact = isCompactTouchDevice();
      /*
       * Mỗi lần đổi câu, trình duyệt có thể tự "neo" vị trí cuộn (scroll anchoring) khi
       * chiều cao thẻ câu thay đổi — và nó hiệu chỉnh bằng số lẻ. Khung cuộn nằm ở offset
       * lẻ thì toàn bộ chữ được vẽ ở nửa pixel → nhoè ngay sau khi chuyển câu. Hẹn sẵn
       * việc làm tròn vị trí sau khi layout ổn định.
       */
      cleanupSnapRef.current?.();
      cleanupSnapRef.current = snapPageScrollAfterSettle(compact ? 160 : 260);
      const topOffset = compact ? 10 : 18;
      const viewportH = window.innerHeight || document.documentElement.clientHeight || 700;
      const isTooHigh = rect.top < topOffset - 4;
      // Ngưỡng rộng hơn trước: trước đây khung câu nằm ở nửa dưới màn hình là trang tự
      // kéo lên, nên mỗi lần xáo trộn / tự chuyển câu người dùng thấy trang "nhảy liên tục".
      const isTooLow = compact ? rect.top > viewportH * 0.42 : rect.top > viewportH * 0.72;
      if (!isTooHigh && !isTooLow) return;

      // pageScrollTop/scrollPageTo xử lý cả trường hợp OverlayScrollbars biến <body>
      // thành khung cuộn (khi đó window.scrollY luôn bằng 0 và window.scrollTo không tác dụng).
      const current = pageScrollTop();
      const targetTop = Math.max(0, Math.round(current + rect.top - topOffset));
      if (Math.abs(current - targetTop) < 6) return;
      scrollPageTo(targetTop, compact ? 'auto' : 'smooth');
      // Cuộn mượt dài hơn 260ms → hẹn lại việc làm tròn vị trí cho sau khi cuộn dừng.
      if (!compact) {
        cleanupSnapRef.current?.();
        cleanupSnapRef.current = snapPageScrollAfterSettle(900);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [stageRef, navSeq]);

  useEffect(() => () => { cleanupSnapRef.current?.(); }, []);
}

/**
 * Bộ đếm tự chuyển câu tập trung:
 *  - Chạy tween scaleX thuần GPU trên thanh tiến độ đếm ngược (0 re-render/giây).
 *  - Tự hủy sạch khi mở modal, rời tab, đổi câu thủ công hoặc unmount.
 */
export function useAutoAdvance({ pending, barRef, paused, onAdvance, onCancel }) {
  const advanceRef = useRef(onAdvance);
  const cancelRef = useRef(onCancel);
  advanceRef.current = onAdvance;
  cancelRef.current = onCancel;

  useEffect(() => {
    if (!pending || paused) return undefined;
    const bar = barRef.current;
    let tween;
    if (bar) {
      tween = gsap.fromTo(
        bar,
        { scaleX: 1 },
        { scaleX: 0, duration: pending.durationMs / 1000, ease: 'none', overwrite: 'auto' },
      );
    }
    const timer = window.setTimeout(() => {
      advanceRef.current?.(pending.targetIndex);
    }, pending.durationMs);

    const onVisibility = () => {
      if (document.hidden) cancelRef.current?.();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearTimeout(timer);
      tween?.kill();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pending, barRef, paused]);
}

/**
 * Vuốt ngang chuyển câu trên điện thoại (passive listeners, lọc góc chặt
 * để không bao giờ xung đột với cuộn dọc đọc đề hay vuốt thanh số câu).
 */
export function useHorizontalSwipe(targetRef, { enabled = true, onPrev, onNext } = {}) {
  const handlersRef = useRef({ onPrev, onNext });
  handlersRef.current = { onPrev, onNext };

  useEffect(() => {
    const el = targetRef.current;
    if (!el || !enabled) return undefined;

    const IGNORE_SELECTOR = 'input, textarea, select, button, a, .figure-zoom-surface, .question-index-grid, .practice-types, .math-block, table, pre, code';
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let active = false;

    const onTouchStart = (event) => {
      if (event.touches.length !== 1) {
        active = false;
        return;
      }
      const target = event.target;
      if (target && typeof target.closest === 'function' && target.closest(IGNORE_SELECTOR)) {
        active = false;
        return;
      }
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      startTime = Date.now();
      active = true;
    };

    const onTouchMove = (event) => {
      if (!active || event.touches.length !== 1) active = false;
    };

    const onTouchEnd = (event) => {
      if (!active) return;
      active = false;
      const touch = event.changedTouches?.[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      const elapsed = Date.now() - startTime;
      if (elapsed > 520) return;
      if (Math.abs(dx) < 68) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.9) return;
      if (dx < 0) handlersRef.current.onNext?.();
      else handlersRef.current.onPrev?.();
    };

    const onTouchCancel = () => { active = false; };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [targetRef, enabled]);
}

/** Chống chạm đúp vô tình trong khoảng cooldownMs (mặc định 180ms). */
export function useTapGuard(cooldownMs = 180) {
  const lastRef = useRef(0);
  return useCallback(() => {
    const now = performance.now();
    if (now - lastRef.current < cooldownMs) return false;
    lastRef.current = now;
    return true;
  }, [cooldownMs]);
}
