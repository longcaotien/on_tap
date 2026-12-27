import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { motion } from 'motion/react';

/*
 * Lớp animation tối ưu hiệu năng cho khu vực Luyện tập (Practice).
 *  - Chỉ animate thuộc tính GPU composited (transform, opacity) — KHÔNG animate height/margin
 *    hay layoutScroll/popLayout gây giật khung hình trên điện thoại.
 *  - Tự động giảm chi phí trên thiết bị màn hình nhỏ / cảm ứng (mobile-first 60fps).
 */

export const PRACTICE_EASE = [0.22, 1, 0.36, 1];
export const PRACTICE_EXIT_EASE = [0.4, 0, 1, 1];

export const checkPopSpring = { type: 'spring', stiffness: 520, damping: 24, mass: 0.6 };
export const modalSpring = { type: 'spring', stiffness: 420, damping: 32, mass: 0.82 };

/**
 * Gỡ `transform` / `will-change` còn sót lại sau khi hiệu ứng chạy xong.
 *
 * Một phần tử bị "ghim" thành layer đồ hoạ sẽ khiến toàn bộ chữ bên trong được vẽ lại ở
 * tỉ lệ lẻ (nhất là màn hình 125%/150% hoặc điện thoại) → chữ nhoè kéo dài sau khi
 * chuyển câu. Gọi hàm này khi animation đã kết thúc.
 */
export function clearMotionStyle(el) {
  if (!el || !el.style) return;
  el.style.removeProperty('transform');
  el.style.removeProperty('will-change');
  el.style.removeProperty('translate');
}

/** Người dùng có bật "giảm chuyển động" ở hệ điều hành/trình duyệt? */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Nhận diện điện thoại / thiết bị cảm ứng để ưu tiên chuyển động siêu nhẹ 60fps. */
export function isCompactTouchDevice() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(max-width: 850px), (hover: none), (pointer: coarse)').matches;
}

/*
 * Chuyển câu tức thì (không delay exit) — chỉ trượt GPU theo x/y.
 *
 * KHÔNG animate opacity ở đây: thẻ câu được remount cho MỖI câu (key đổi), nên trước đây
 * toàn bộ đề bài + đáp án luôn bắt đầu ở opacity 0.25 rồi mới đậm dần → mắt thấy như
 * "nháy một cái" và "chữ bị mờ". Bỏ fade, chỉ giữ trượt ngang/dọc.
 */
export const questionCardVariants = {
  enter: (direction = 0) => (
    direction === 0
      ? { y: 10 }
      : { x: direction > 0 ? 22 : -22 }
  ),
  center: {
    x: 0,
    y: 0,
    transition: { duration: 0.22, ease: PRACTICE_EASE },
  },
};

/** Mở lời giải / đáp án bằng opacity + translateY thuần GPU (tránh layout thrash từ height: auto). */
export const drawerVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: PRACTICE_EASE } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.12, ease: PRACTICE_EXIT_EASE } },
};

export const statementExplanationVariants = {
  initial: { opacity: 0, y: 5 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease: PRACTICE_EASE } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

export const selfRateVariants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, delay: 0.04, ease: PRACTICE_EASE } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

export const noticeBannerVariants = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: PRACTICE_EASE } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.14, ease: PRACTICE_EXIT_EASE } },
};

export const backdropMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.16 } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
};

export const modalCardMotion = {
  initial: { opacity: 0, y: 12, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1, transition: modalSpring },
  exit: { opacity: 0, y: 6, scale: 0.98, transition: { duration: 0.12, ease: PRACTICE_EXIT_EASE } },
};

export const lightboxBackdropMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18 } },
  exit: { opacity: 0, transition: { duration: 0.14 } },
};

export const lightboxCardMotion = {
  initial: { opacity: 0, scale: 0.94, y: 10 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.22, ease: PRACTICE_EASE } },
  exit: { opacity: 0, scale: 0.96, y: 6, transition: { duration: 0.13, ease: PRACTICE_EXIT_EASE } },
};

/**
 * Số/nhãn lật nhẹ không dùng AnimatePresence popLayout (loại bỏ hoàn toàn
 * synchronous getBoundingClientRect() khi chuyển câu trên điện thoại).
 */
export function RollingValue({ value, direction = 1, className = '' }) {
  return (
    <span className={`rolling-num-clip ${className}`}>
      <motion.span
        key={String(value)}
        className="rolling-num-item"
        initial={{ opacity: 0.35, y: direction >= 0 ? 6 : -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: PRACTICE_EASE }}
      >
        {value}
      </motion.span>
    </span>
  );
}

const SPARK_COLORS = ['#6e9670', '#edc479', '#8fb390', '#e07b4d', '#b8cfa9', '#d2a255'];
const DESKTOP_GLYPHS = ['•', '✦', '•', '✳', '•', '✦', '•', '•'];
const MOBILE_DOTS = ['•', '•', '•', '•', '•'];

/** Bắn hạt chấm nhẹ khi trả lời đúng. */
export function spawnSparkBurst(originEl, hostEl) {
  if (!originEl) return undefined;
  const host = hostEl || originEl.offsetParent || originEl.parentElement || document.body;
  const originRect = originEl.getBoundingClientRect();
  const hostRect = host.getBoundingClientRect();
  if (!originRect.width && !originRect.height) return undefined;

  const compact = isCompactTouchDevice();
  const palette = SPARK_COLORS;
  const glyphs = compact ? MOBILE_DOTS : DESKTOP_GLYPHS;

  const layer = document.createElement('span');
  layer.className = 'spark-burst-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.left = `${originRect.left - hostRect.left + originRect.width / 2}px`;
  layer.style.top = `${originRect.top - hostRect.top + originRect.height / 2}px`;

  const particles = glyphs.map((glyph, idx) => {
    const p = document.createElement('span');
    p.className = glyph === '•' ? 'spark-dot' : 'spark-glyph';
    const color = glyph === '❄' ? '#7fb4d6' : palette[idx % palette.length];
    p.style.color = color;
    if (glyph === '•') p.style.backgroundColor = color;
    else p.textContent = glyph;
    layer.appendChild(p);
    return p;
  });

  host.appendChild(layer);

  const tweens = particles.map((p, idx) => {
    const baseAngle = (Math.PI * 2 * idx) / particles.length;
    const angle = baseAngle + (Math.random() - 0.5) * 0.35;
    const dist = compact ? 18 + Math.random() * 14 : 24 + Math.random() * 22;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 6;

    return gsap.timeline()
      .fromTo(
        p,
        { x: 0, y: 0, scale: 0.4, opacity: 1 },
        {
          x: dx,
          y: dy,
          scale: compact ? 0.9 : 1.05,
          duration: compact ? 0.3 : 0.38,
          ease: 'power3.out',
        },
      )
      .to(p, {
        y: dy + 10,
        scale: 0.2,
        opacity: 0,
        duration: 0.2,
        ease: 'power2.in',
      });
  });

  const cleanupTimer = window.setTimeout(() => layer.remove(), 680);
  return () => {
    window.clearTimeout(cleanupTimer);
    tweens.forEach((tl) => tl.kill());
    layer.remove();
  };
}

/** Rung ngang ngắn gọn khi chọn sai hoặc nhập sai. */
export function playShake(el) {
  if (!el) return undefined;
  return gsap.fromTo(
    el,
    { x: 0 },
    {
      keyframes: [
        { x: -6, duration: 0.05 },
        { x: 5, duration: 0.055 },
        { x: -3.5, duration: 0.05 },
        { x: 0, duration: 0.075 },
      ],
      ease: 'power2.out',
      overwrite: 'auto',
      // Dọn TOÀN BỘ transform: chỉ xoá `x` có thể để lại `translate3d(0,0,0)` —
      // một transform 3D "rỗng" vẫn tạo layer và làm chữ bên trong nhoè.
      clearProps: 'transform',
    },
  );
}

/** Hiệu ứng mở màn Luyện tập (trên mobile chỉ fade rất nhanh để không giật sau khi chuyển trang). */
export function usePracticeEntrance(scopeRef, enabled = true) {
  useLayoutEffect(() => {
    const scope = scopeRef.current;
    if (!scope || !enabled) return undefined;
    if (isCompactTouchDevice()) return undefined;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      const addFrom = (selector, vars, position) => {
        if (scope.querySelector(selector)) tl.from(selector, vars, position);
      };
      /*
       * Chỉ animate phần "khung" nhỏ phía trên. KHÔNG fade `.question-stage` và
       * `.question-rail`: hai khối này chứa toàn bộ đề bài và danh sách câu, fade từ
       * opacity 0 khiến người dùng thấy nội dung "nháy" đúng lúc vừa vào bài.
       */
      addFrom('.practice-topline', { y: -8, autoAlpha: 0, duration: 0.24, clearProps: 'transform,opacity,visibility' });
      addFrom('.practice-heading > *', { y: 8, autoAlpha: 0, duration: 0.28, stagger: 0.04, clearProps: 'transform,opacity,visibility' }, 0.02);
      addFrom('.practice-controls > *', { y: 6, autoAlpha: 0, duration: 0.26, stagger: 0.03, clearProps: 'transform,opacity,visibility' }, 0.06);
      addFrom('.practice-types', { y: 5, autoAlpha: 0, duration: 0.24, clearProps: 'transform,opacity,visibility' }, 0.1);
      addFrom('.practice-progress', { y: 5, autoAlpha: 0, duration: 0.24, clearProps: 'transform,opacity,visibility' }, 0.12);
    }, scope);
    return () => ctx.revert();
  }, [scopeRef, enabled]);
}

/** Thanh tiến độ dùng scaleX (GPU composited); tia sáng chỉ chạy trên desktop. */
export function useProgressBarMotion(positionRef, answeredRef, sheenRef, positionRatio, answeredRatio, pulseKey) {
  const prevPulse = useRef(pulseKey);
  useLayoutEffect(() => {
    const duration = isCompactTouchDevice() ? 0.28 : 0.44;
    if (positionRef.current) {
      gsap.to(positionRef.current, {
        scaleX: Math.max(0, Math.min(1, positionRatio)),
        duration,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
    if (answeredRef.current) {
      gsap.to(answeredRef.current, {
        scaleX: Math.max(0, Math.min(1, answeredRatio)),
        duration: duration + 0.06,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  }, [positionRef, answeredRef, positionRatio, answeredRatio]);

  useEffect(() => {
    if (pulseKey === prevPulse.current) return undefined;
    prevPulse.current = pulseKey;
    if (isCompactTouchDevice()) return undefined;
    const sheenEl = sheenRef.current;
    if (!sheenEl) return undefined;
    const tween = gsap.fromTo(
      sheenEl,
      { xPercent: -120, autoAlpha: 0.8 },
      { xPercent: 320, autoAlpha: 0, duration: 0.58, ease: 'power2.out', overwrite: 'auto' },
    );
    return () => tween.kill();
  }, [sheenRef, pulseKey]);
}

/** Stagger lựa chọn trên desktop; mobile bỏ qua để không đánh nhau với hiệu ứng trượt thẻ câu. */
export function playQuestionContentStagger(panelEl) {
  if (!panelEl || isCompactTouchDevice() || prefersReducedMotion()) return undefined;
  const targets = panelEl.querySelectorAll('.answer-option, .statement-card, .short-item');
  if (!targets.length) return undefined;
  const limited = Array.from(targets).slice(0, 8);
  /*
   * Chỉ trượt dọc, KHÔNG bắt đầu từ opacity 0.4.
   * Trước đây nếu người dùng bấm đáp án ngay khi thẻ câu vừa hiện, tween phản hồi
   * (`overwrite: 'auto'`) có thể cắt ngang tween này và để lại opacity dở dang →
   * chữ trông bị mờ cho tới lần đổi câu sau.
   */
  return gsap.fromTo(
    limited,
    { y: 7 },
    {
      y: 0,
      duration: 0.22,
      stagger: 0.028,
      delay: 0.03,
      ease: 'power3.out',
      overwrite: 'auto',
      clearProps: 'transform',
    },
  );
}

/** Phản hồi GSAP ngay khoảnh khắc chọn đáp án trắc nghiệm (MCQ). */
export function playMcqOutcome(panelEl, selectedIndex, correctIndex) {
  if (!panelEl) return undefined;
  const options = panelEl.querySelectorAll('.answer-option');
  const selectedEl = options[selectedIndex];
  const rightEl = options[correctIndex];
  const cleanups = [];

  if (selectedIndex === correctIndex && selectedEl) {
    const tween = gsap.fromTo(
      selectedEl,
      { scale: 0.98 },
      {
        keyframes: [
          { scale: 1.015, duration: 0.13, ease: 'power2.out' },
          { scale: 1, duration: 0.22, ease: 'back.out(2)' },
        ],
        overwrite: 'auto',
        clearProps: 'transform',
      },
    );
    cleanups.push(() => tween.kill());
    const badge = selectedEl.querySelector('.option-letter') || selectedEl;
    const stopBurst = spawnSparkBurst(badge, panelEl);
    if (stopBurst) cleanups.push(stopBurst);
  } else {
    if (selectedEl) {
      const shake = playShake(selectedEl);
      if (shake) cleanups.push(() => shake.kill());
    }
    if (rightEl && !isCompactTouchDevice()) {
      const spotlight = gsap.fromTo(
        rightEl,
        { scale: 0.988 },
        {
          scale: 1,
          duration: 0.28,
          delay: 0.06,
          ease: 'back.out(1.8)',
          overwrite: 'auto',
          clearProps: 'transform',
        },
      );
      cleanups.push(() => spotlight.kill());
    }
  }

  return () => cleanups.forEach((fn) => fn());
}

/** Phản hồi khi kiểm tra câu Đúng – Sai. */
export function playTfOutcome(panelEl, results = []) {
  if (!panelEl) return undefined;
  const cards = panelEl.querySelectorAll('.statement-card');
  const cleanups = [];
  const compact = isCompactTouchDevice();
  cards.forEach((card, i) => {
    const ok = Boolean(results[i]);
    if (ok) {
      if (compact) return;
      const t = gsap.fromTo(
        card,
        { scale: 0.99 },
        { scale: 1, duration: 0.24, delay: i * 0.04, ease: 'back.out(1.6)', overwrite: 'auto', clearProps: 'transform' },
      );
      cleanups.push(() => t.kill());
    } else {
      let shakeTween;
      const t = gsap.delayedCall(compact ? 0 : i * 0.04, () => { shakeTween = playShake(card); });
      cleanups.push(() => { t.kill(); shakeTween?.kill(); });
    }
  });
  if (results.length > 0 && results.every(Boolean)) {
    const feedback = panelEl.querySelector('.answer-feedback-head');
    if (feedback) {
      const stop = spawnSparkBurst(feedback, panelEl);
      if (stop) cleanups.push(stop);
    }
  }
  return () => cleanups.forEach((fn) => fn());
}

/** Phản hồi câu Trả lời ngắn (đếm mệnh đề). */
export function playShortItemsOutcome(panelEl, isCorrect) {
  if (!panelEl) return undefined;
  const cleanups = [];
  const inputEl = panelEl.querySelector('.short-entry input');
  if (isCorrect) {
    const stop = spawnSparkBurst(inputEl || panelEl.querySelector('.short-entry'), panelEl);
    if (stop) cleanups.push(stop);
  } else if (inputEl) {
    const shake = playShake(inputEl);
    if (shake) cleanups.push(() => shake.kill());
  }
  return () => cleanups.forEach((fn) => fn());
}

/** Phản hồi nhẹ khi tự đánh giá Đã hiểu / Cần ôn lại. */
export function playSelfRateFeedback(panelEl, understood) {
  if (!panelEl || !understood) return undefined;
  const target = panelEl.querySelector('.answer-feedback-head') || panelEl.querySelector('.answer-feedback');
  if (!target) return undefined;
  return spawnSparkBurst(target, panelEl);
}

/** Bật nhẹ ô số câu trong thanh danh sách ngay khi vừa chấm xong. */
export function playRailButtonPulse(gridEl, buttonIndex, isCorrect) {
  if (!gridEl) return undefined;
  const btn = gridEl.children[buttonIndex];
  if (!btn) return undefined;
  if (isCorrect) {
    return gsap.fromTo(
      btn,
      { scale: 0.84 },
      {
        keyframes: [
          { scale: 1.16, duration: 0.12, ease: 'power2.out' },
          { scale: 1, duration: 0.2, ease: 'back.out(2)' },
        ],
        overwrite: 'auto',
        clearProps: 'transform',
      },
    );
  }
  return playShake(btn);
}

/** Sóng xáo trộn cho danh sách câu (giới hạn ít nút trên điện thoại để luôn mượt). */
export function playShuffleWave(gridEl, iconEl) {
  if (prefersReducedMotion()) return undefined;
  const cleanups = [];
  if (iconEl) {
    const spin = gsap.fromTo(
      iconEl,
      { rotation: 0 },
      { rotation: 180, duration: 0.36, ease: 'back.out(1.6)', overwrite: 'auto', clearProps: 'transform' },
    );
    cleanups.push(() => spin.kill());
  }
  if (gridEl) {
    const limit = isCompactTouchDevice() ? 14 : 36;
    const subset = Array.from(gridEl.children).slice(0, limit);
    if (subset.length) {
      const wave = gsap.fromTo(
        subset,
        { scale: 0.88 },
        {
          scale: 1,
          duration: 0.22,
          stagger: { each: 0.009, from: 'random' },
          ease: 'power2.out',
          overwrite: 'auto',
          clearProps: 'transform',
        },
      );
      cleanups.push(() => wave.kill());
    }
  }
  return () => cleanups.forEach((fn) => fn());
}

/** Hiệu ứng đặt lại bài làm: xoay ngược icon và lướt nhẹ thanh danh sách câu. */
export function playResetWave(gridEl, iconEl) {
  if (prefersReducedMotion()) return undefined;
  const cleanups = [];
  if (iconEl) {
    const spin = gsap.fromTo(
      iconEl,
      { rotation: 0 },
      { rotation: -360, duration: 0.44, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' },
    );
    cleanups.push(() => spin.kill());
  }
  if (gridEl) {
    const limit = isCompactTouchDevice() ? 14 : 36;
    const subset = Array.from(gridEl.children).slice(0, limit);
    if (subset.length) {
      const wave = gsap.fromTo(
        subset,
        { scale: 0.9 },
        {
          scale: 1,
          duration: 0.2,
          stagger: 0.009,
          ease: 'power2.out',
          overwrite: 'auto',
          clearProps: 'transform',
        },
      );
      cleanups.push(() => wave.kill());
    }
  }
  return () => cleanups.forEach((fn) => fn());
}

/** Đổi bộ lọc môn/loại/chuyên đề: lướt nhẹ các ô đang hiện trên thanh danh sách câu. */
export function playRailRefreshWave(gridEl) {
  if (!gridEl || isCompactTouchDevice() || prefersReducedMotion()) return undefined;
  const subset = Array.from(gridEl.children).slice(0, 30);
  if (!subset.length) return undefined;
  return gsap.fromTo(
    subset,
    { scale: 0.92 },
    {
      scale: 1,
      duration: 0.18,
      stagger: 0.008,
      ease: 'power2.out',
      overwrite: 'auto',
      clearProps: 'transform',
    },
  );
}

/**
 * Tự cuộn thanh danh sách câu (chỉ cuộn .question-index-grid, hoãn qua rAF để không
 * chặn frame phản hồi chạm trên điện thoại).
 */
export function useRailAutoScroll(gridRef, index, filterKey) {
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const grid = gridRef.current;
      if (!grid) return;
      const btn = grid.children[index];
      if (!btn) return;

      const btnLeft = btn.offsetLeft;
      const btnRight = btnLeft + btn.offsetWidth;
      const btnTop = btn.offsetTop;
      const btnBottom = btnTop + btn.offsetHeight;
      const pad = 10;

      let targetLeft = grid.scrollLeft;
      let targetTop = grid.scrollTop;

      if (grid.scrollWidth > grid.clientWidth + 2) {
        if (btnLeft - pad < grid.scrollLeft) targetLeft = Math.max(0, btnLeft - pad);
        else if (btnRight + pad > grid.scrollLeft + grid.clientWidth) targetLeft = btnRight + pad - grid.clientWidth;
      }
      if (grid.scrollHeight > grid.clientHeight + 2) {
        if (btnTop - pad < grid.scrollTop) targetTop = Math.max(0, btnTop - pad);
        else if (btnBottom + pad > grid.scrollTop + grid.clientHeight) targetTop = btnBottom + pad - grid.clientHeight;
      }

      if (targetLeft !== grid.scrollLeft || targetTop !== grid.scrollTop) {
        /*
         * Luôn cuộn NGAY với toạ độ nguyên:
         * - Hai cuộn mượt (thanh số câu + cả trang) tranh nhau từng gây cảm giác "khựng".
         * - Cuộn mượt dễ dừng ở vị trí lẻ (12.5px…) → các con số trong thanh bị vẽ ở nửa
         *   pixel và trông nhoè đúng lúc vừa chuyển câu.
         */
        grid.scrollTo({ left: Math.round(targetLeft), top: Math.round(targetTop), behavior: 'auto' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [gridRef, index, filterKey]);
}
