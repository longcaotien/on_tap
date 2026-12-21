import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { AnimatePresence, motion } from 'motion/react';

/*
 * Lớp animation riêng cho khu vực Luyện tập (Practice).
 *  - Motion (motion/react): chuyển câu theo hướng trước/sau, thanh trượt chọn dạng câu,
 *    viền câu đang làm trên thanh danh sách, mở lời giải/đáp án mượt, modal báo lỗi.
 *  - GSAP: hoạt ảnh vào màn luyện tập, thanh tiến độ scaleX + tia sáng, rung nhẹ khi sai,
 *    bật nảy + tia hạt giấy ấm khi đúng, hiệu ứng xáo trộn bộ câu hỏi.
 */

export const PRACTICE_EASE = [0.22, 1, 0.36, 1];
export const PRACTICE_EXIT_EASE = [0.4, 0, 1, 1];

export const typePillSpring = { type: 'spring', stiffness: 520, damping: 38, mass: 0.78 };
export const railActiveSpring = { type: 'spring', stiffness: 480, damping: 35, mass: 0.74 };
export const choicePillSpring = { type: 'spring', stiffness: 560, damping: 30, mass: 0.68 };
export const checkPopSpring = { type: 'spring', stiffness: 520, damping: 20, mass: 0.62 };
export const modalSpring = { type: 'spring', stiffness: 420, damping: 30, mass: 0.85 };

export const questionCardVariants = {
  enter: (direction = 0) => (
    direction === 0
      ? { opacity: 0, y: 14, scale: 0.986 }
      : { opacity: 0, x: direction > 0 ? 34 : -34, scale: 0.992 }
  ),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: { duration: 0.3, ease: PRACTICE_EASE },
  },
  exit: (direction = 0) => (
    direction === 0
      ? { opacity: 0, y: -10, scale: 0.988, transition: { duration: 0.14, ease: PRACTICE_EXIT_EASE } }
      : { opacity: 0, x: direction > 0 ? -26 : 26, scale: 0.992, transition: { duration: 0.14, ease: PRACTICE_EXIT_EASE } }
  ),
};

export const digitRollVariants = {
  enter: (direction = 1) => ({ opacity: 0, y: direction >= 0 ? 10 : -10 }),
  center: { opacity: 1, y: 0, transition: { duration: 0.24, ease: PRACTICE_EASE } },
  exit: (direction = 1) => ({ opacity: 0, y: direction >= 0 ? -10 : 10, transition: { duration: 0.12, ease: PRACTICE_EXIT_EASE } }),
};

export const drawerVariants = {
  initial: { opacity: 0, height: 0, marginTop: 0 },
  animate: {
    opacity: 1,
    height: 'auto',
    marginTop: 13,
    transition: {
      height: { duration: 0.32, ease: PRACTICE_EASE },
      opacity: { duration: 0.24, delay: 0.06 },
      marginTop: { duration: 0.28, ease: PRACTICE_EASE },
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    marginTop: 0,
    transition: {
      height: { duration: 0.18, ease: PRACTICE_EXIT_EASE },
      opacity: { duration: 0.11 },
      marginTop: { duration: 0.18, ease: PRACTICE_EXIT_EASE },
    },
  },
};

export const statementExplanationVariants = {
  initial: { opacity: 0, height: 0, marginTop: 0 },
  animate: {
    opacity: 1,
    height: 'auto',
    marginTop: 8,
    transition: {
      height: { duration: 0.28, ease: PRACTICE_EASE },
      opacity: { duration: 0.22, delay: 0.05 },
      marginTop: { duration: 0.24, ease: PRACTICE_EASE },
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    marginTop: 0,
    transition: { duration: 0.16, ease: PRACTICE_EXIT_EASE },
  },
};

export const selfRateVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.26, delay: 0.08, ease: PRACTICE_EASE } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.14 } },
};

export const noticeBannerVariants = {
  initial: { opacity: 0, y: -10, height: 0 },
  animate: {
    opacity: 1,
    y: 0,
    height: 'auto',
    transition: { duration: 0.3, ease: PRACTICE_EASE },
  },
  exit: { opacity: 0, y: -6, height: 0, transition: { duration: 0.18 } },
};

export const backdropMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

export const modalCardMotion = {
  initial: { opacity: 0, y: 14, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: modalSpring },
  exit: { opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.14, ease: PRACTICE_EXIT_EASE } },
};

export const lightboxBackdropMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};

export const lightboxCardMotion = {
  initial: { opacity: 0, scale: 0.92, y: 12 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 400, damping: 32, mass: 0.85 } },
  exit: { opacity: 0, scale: 0.95, y: 8, transition: { duration: 0.15, ease: PRACTICE_EXIT_EASE } },
};

/** Số/nhãn lật dọc mượt khi chuyển câu hoặc tăng bộ đếm. */
export function RollingValue({ value, direction = 1, className = '' }) {
  return (
    <span className={`rolling-num-clip ${className}`}>
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.span
          key={String(value)}
          className="rolling-num-item"
          custom={direction}
          variants={digitRollVariants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const SPARK_COLORS = ['#6e9670', '#edc479', '#8fb390', '#e07b4d', '#b8cfa9', '#d2a255'];
const SPARK_GLYPHS = ['•', '✦', '•', '✳', '•', '✦', '•', '•'];

/** Bắn vài hạt giấy ấm theo bảng màu sổ tay khi trả lời đúng (GSAP, tự dọn DOM). */
export function spawnSparkBurst(originEl, hostEl) {
  if (!originEl) return undefined;
  const host = hostEl || originEl.offsetParent || originEl.parentElement || document.body;
  const originRect = originEl.getBoundingClientRect();
  const hostRect = host.getBoundingClientRect();
  if (!originRect.width && !originRect.height) return undefined;

  const layer = document.createElement('span');
  layer.className = 'spark-burst-layer';
  layer.setAttribute('aria-hidden', 'true');
  const cx = originRect.left - hostRect.left + originRect.width / 2;
  const cy = originRect.top - hostRect.top + originRect.height / 2;
  layer.style.left = `${cx}px`;
  layer.style.top = `${cy}px`;

  const particles = SPARK_GLYPHS.map((glyph, idx) => {
    const p = document.createElement('span');
    p.className = glyph === '•' ? 'spark-dot' : 'spark-glyph';
    p.style.color = SPARK_COLORS[idx % SPARK_COLORS.length];
    p.style.backgroundColor = glyph === '•' ? SPARK_COLORS[idx % SPARK_COLORS.length] : 'transparent';
    if (glyph !== '•') p.textContent = glyph;
    layer.appendChild(p);
    return p;
  });

  host.appendChild(layer);

  const tweens = particles.map((p, idx) => {
    const baseAngle = (Math.PI * 2 * idx) / particles.length;
    const angle = baseAngle + (Math.random() - 0.5) * 0.42;
    const dist = 24 + Math.random() * 24;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 8;

    return gsap.timeline({ delay: idx * 0.012 })
      .fromTo(
        p,
        { x: 0, y: 0, scale: 0, rotation: 0, autoAlpha: 1 },
        {
          x: dx,
          y: dy,
          scale: 0.95 + Math.random() * 0.45,
          rotation: (idx % 2 === 0 ? 1 : -1) * (50 + Math.random() * 70),
          duration: 0.38 + Math.random() * 0.14,
          ease: 'power3.out',
        },
      )
      .to(p, {
        y: dy + 14,
        scale: 0.25,
        autoAlpha: 0,
        duration: 0.24,
        ease: 'power2.in',
      });
  });

  const cleanupTimer = window.setTimeout(() => layer.remove(), 820);
  return () => {
    window.clearTimeout(cleanupTimer);
    tweens.forEach((tl) => tl.kill());
    layer.remove();
  };
}

/** Rung ngang giảm chấn khi chọn sai hoặc nhập sai. */
export function playShake(el) {
  if (!el) return undefined;
  return gsap.fromTo(
    el,
    { x: 0 },
    {
      keyframes: [
        { x: -7, duration: 0.055 },
        { x: 6, duration: 0.06 },
        { x: -4.5, duration: 0.06 },
        { x: 2.5, duration: 0.055 },
        { x: 0, duration: 0.09 },
      ],
      ease: 'power2.out',
      overwrite: 'auto',
      clearProps: 'x',
    },
  );
}

/** Hiệu ứng mở màn hình Luyện tập bằng GSAP timeline (an toàn React StrictMode). */
export function usePracticeEntrance(scopeRef, enabled = true) {
  useLayoutEffect(() => {
    const scope = scopeRef.current;
    if (!scope || !enabled) return undefined;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      const addFrom = (selector, vars, position) => {
        if (scope.querySelector(selector)) tl.from(selector, vars, position);
      };
      addFrom('.practice-topline', { y: -8, autoAlpha: 0, duration: 0.34, clearProps: 'transform,opacity,visibility' });
      addFrom('.practice-heading > *', { y: 12, autoAlpha: 0, duration: 0.42, stagger: 0.06, clearProps: 'transform,opacity,visibility' }, 0.05);
      addFrom('.practice-controls > *', { y: 10, autoAlpha: 0, duration: 0.38, stagger: 0.05, clearProps: 'transform,opacity,visibility' }, 0.12);
      addFrom('.practice-types', { y: 8, autoAlpha: 0, duration: 0.34, clearProps: 'transform,opacity,visibility' }, 0.2);
      addFrom('.practice-progress', { y: 8, autoAlpha: 0, duration: 0.34, clearProps: 'transform,opacity,visibility' }, 0.24);
      addFrom('.question-rail', { x: -14, autoAlpha: 0, duration: 0.44, clearProps: 'transform,opacity,visibility' }, 0.28);
      addFrom('.question-stage', { y: 16, autoAlpha: 0, duration: 0.46, clearProps: 'transform,opacity,visibility' }, 0.3);
    }, scope);
    return () => ctx.revert();
  }, [scopeRef, enabled]);
}

/** Thanh tiến độ dùng scaleX (GPU composited) + tia sáng mảnh khi chuyển câu hoặc trả lời. */
export function useProgressBarMotion(positionRef, answeredRef, sheenRef, positionRatio, answeredRatio, pulseKey) {
  const prevPulse = useRef(pulseKey);
  useLayoutEffect(() => {
    const posEl = positionRef.current;
    if (posEl) {
      gsap.to(posEl, {
        scaleX: Math.max(0, Math.min(1, positionRatio)),
        duration: 0.5,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
    const ansEl = answeredRef.current;
    if (ansEl) {
      gsap.to(ansEl, {
        scaleX: Math.max(0, Math.min(1, answeredRatio)),
        duration: 0.58,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  }, [positionRef, answeredRef, positionRatio, answeredRatio]);

  useEffect(() => {
    if (pulseKey === prevPulse.current) return undefined;
    prevPulse.current = pulseKey;
    const sheenEl = sheenRef.current;
    if (!sheenEl) return undefined;
    const tween = gsap.fromTo(
      sheenEl,
      { xPercent: -120, autoAlpha: 0.85 },
      { xPercent: 320, autoAlpha: 0, duration: 0.65, ease: 'power2.out', overwrite: 'auto' },
    );
    return () => tween.kill();
  }, [sheenRef, pulseKey]);
}

/** Stagger mượt các lựa chọn/mệnh đề khi thẻ câu hỏi mới xuất hiện. */
export function playQuestionContentStagger(panelEl) {
  if (!panelEl) return undefined;
  const targets = panelEl.querySelectorAll('.answer-option, .statement-card, .short-item');
  if (!targets.length) return undefined;
  const limited = Array.from(targets).slice(0, 10);
  return gsap.fromTo(
    limited,
    { y: 9, autoAlpha: 0.25 },
    {
      y: 0,
      autoAlpha: 1,
      duration: 0.28,
      stagger: 0.036,
      delay: 0.05,
      ease: 'power3.out',
      overwrite: 'auto',
      clearProps: 'transform,opacity,visibility',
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
      { scale: 0.972 },
      {
        keyframes: [
          { scale: 1.018, duration: 0.16, ease: 'power2.out' },
          { scale: 1, duration: 0.28, ease: 'back.out(2.2)' },
        ],
        overwrite: 'auto',
        clearProps: 'scale',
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
    if (rightEl) {
      const spotlight = gsap.fromTo(
        rightEl,
        { scale: 0.985, y: 2 },
        {
          scale: 1,
          y: 0,
          duration: 0.36,
          delay: 0.08,
          ease: 'back.out(2)',
          overwrite: 'auto',
          clearProps: 'transform',
        },
      );
      cleanups.push(() => spotlight.kill());
    }
  }

  return () => cleanups.forEach((fn) => fn());
}

/** Phản hồi nối tiếp từng mệnh đề khi kiểm tra câu Đúng – Sai. */
export function playTfOutcome(panelEl, results = []) {
  if (!panelEl) return undefined;
  const cards = panelEl.querySelectorAll('.statement-card');
  const cleanups = [];
  cards.forEach((card, i) => {
    const ok = Boolean(results[i]);
    if (ok) {
      const t = gsap.fromTo(
        card,
        { scale: 0.986, y: 3 },
        { scale: 1, y: 0, duration: 0.3, delay: i * 0.055, ease: 'back.out(1.8)', overwrite: 'auto', clearProps: 'transform' },
      );
      cleanups.push(() => t.kill());
    } else {
      let shakeTween;
      const t = gsap.delayedCall(i * 0.055, () => { shakeTween = playShake(card); });
      cleanups.push(() => { t.kill(); shakeTween?.kill(); });
    }
  });
  const allCorrect = results.length > 0 && results.every(Boolean);
  if (allCorrect) {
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
  const rows = panelEl.querySelectorAll('.short-item');
  const cleanups = [];
  if (rows.length) {
    const t = gsap.fromTo(
      Array.from(rows).slice(0, 12),
      { x: -4, scale: 0.99 },
      { x: 0, scale: 1, duration: 0.28, stagger: 0.04, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' },
    );
    cleanups.push(() => t.kill());
  }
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
  if (!panelEl) return undefined;
  const target = panelEl.querySelector('.answer-feedback-head') || panelEl.querySelector('.answer-feedback');
  if (!target) return undefined;
  const cleanups = [];
  const t = gsap.fromTo(target, { scale: 0.96 }, { scale: 1, duration: 0.3, ease: 'back.out(2)', clearProps: 'transform' });
  cleanups.push(() => t.kill());
  if (understood) {
    const stop = spawnSparkBurst(target, panelEl);
    if (stop) cleanups.push(stop);
  }
  return () => cleanups.forEach((fn) => fn());
}

/** Rung/bật ô số câu trong thanh danh sách ngay khi vừa chấm xong. */
export function playRailButtonPulse(gridEl, buttonIndex, isCorrect) {
  if (!gridEl) return undefined;
  const buttons = gridEl.querySelectorAll('button');
  const btn = buttons[buttonIndex];
  if (!btn) return undefined;
  if (isCorrect) {
    return gsap.fromTo(
      btn,
      { scale: 0.78 },
      {
        keyframes: [
          { scale: 1.22, duration: 0.16, ease: 'power2.out' },
          { scale: 1, duration: 0.28, ease: 'back.out(2.2)' },
        ],
        overwrite: 'auto',
        clearProps: 'scale',
      },
    );
  }
  return playShake(btn);
}

/** Sóng xáo trộn cho danh sách câu (giới hạn 40 ô đầu để giữ 60fps trên Sinh học 136 câu). */
export function playShuffleWave(gridEl, iconEl) {
  const cleanups = [];
  if (iconEl) {
    const spin = gsap.fromTo(
      iconEl,
      { rotation: 0 },
      { rotation: 180, duration: 0.42, ease: 'back.out(1.6)', overwrite: 'auto', clearProps: 'rotation' },
    );
    cleanups.push(() => spin.kill());
  }
  if (gridEl) {
    const subset = Array.from(gridEl.querySelectorAll('button')).slice(0, 40);
    if (subset.length) {
      const wave = gsap.fromTo(
        subset,
        { scale: 0.82, y: -4, autoAlpha: 0.45 },
        {
          scale: 1,
          y: 0,
          autoAlpha: 1,
          duration: 0.3,
          stagger: { each: 0.012, from: 'random' },
          ease: 'back.out(1.8)',
          overwrite: 'auto',
          clearProps: 'transform,opacity,visibility',
        },
      );
      cleanups.push(() => wave.kill());
    }
  }
  return () => cleanups.forEach((fn) => fn());
}

/** Hiệu ứng đặt lại bài làm: xoay ngược icon và lướt nhẹ thanh danh sách câu. */
export function playResetWave(gridEl, iconEl) {
  const cleanups = [];
  if (iconEl) {
    const spin = gsap.fromTo(
      iconEl,
      { rotation: 0 },
      { rotation: -360, duration: 0.52, ease: 'power3.out', overwrite: 'auto', clearProps: 'rotation' },
    );
    cleanups.push(() => spin.kill());
  }
  if (gridEl) {
    const subset = Array.from(gridEl.querySelectorAll('button')).slice(0, 40);
    if (subset.length) {
      const wave = gsap.fromTo(
        subset,
        { scale: 0.84, autoAlpha: 0.4 },
        {
          scale: 1,
          autoAlpha: 1,
          duration: 0.28,
          stagger: 0.011,
          ease: 'back.out(1.6)',
          overwrite: 'auto',
          clearProps: 'transform,opacity,visibility',
        },
      );
      cleanups.push(() => wave.kill());
    }
  }
  return () => cleanups.forEach((fn) => fn());
}

/** Đổi bộ lọc môn/loại/chuyên đề: lướt nhẹ các ô đầu trên thanh danh sách câu. */
export function playRailRefreshWave(gridEl) {
  if (!gridEl) return undefined;
  const subset = Array.from(gridEl.querySelectorAll('button')).slice(0, 35);
  if (!subset.length) return undefined;
  return gsap.fromTo(
    subset,
    { scale: 0.88, autoAlpha: 0.35 },
    {
      scale: 1,
      autoAlpha: 1,
      duration: 0.24,
      stagger: 0.011,
      ease: 'power2.out',
      overwrite: 'auto',
      clearProps: 'transform,opacity,visibility',
    },
  );
}

/** Tự cuộn thanh danh sách câu (chỉ cuộn container .question-index-grid, không kéo cả trang). */
export function useRailAutoScroll(gridRef, index, filterKey) {
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const btn = grid.querySelectorAll('button')[index];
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
      grid.scrollTo({ left: targetLeft, top: targetTop, behavior: 'smooth' });
    }
  }, [gridRef, index, filterKey]);
}
