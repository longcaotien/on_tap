import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { MotionConfig } from 'motion/react';

/*
 * Lớp animation dùng chung cho Góc Ôn Tập.
 *  - Motion (motion/react): chuyển trang, chỉ báo menu, toast, modal — những thứ gắn với vòng đời React.
 *  - GSAP: hero, số đếm, thanh tiến độ, nghiêng thẻ — timeline và hiệu ứng liên tục.
 * Mọi hiệu ứng đều tắt khi người dùng bật "giảm chuyển động" (prefers-reduced-motion).
 */

const REDUCED = '(prefers-reduced-motion: reduce)';
const NO_PREF = '(prefers-reduced-motion: no-preference)';

export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.(REDUCED).matches;

/** Bọc toàn bộ app: Motion tự tắt chuyển động theo cài đặt hệ thống. */
export function MotionProvider({ children }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export const pageTransition = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.12, ease: 'easeIn' } },
};

export const toastMotion = {
  initial: { opacity: 0, y: 18, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 420, damping: 30 } },
  exit: { opacity: 0, y: 10, scale: 0.97, transition: { duration: 0.16 } },
};

export const navPillSpring = { type: 'spring', stiffness: 520, damping: 40, mass: 0.8 };

/** Số đếm tăng dần bằng GSAP; lần cập nhật sau đếm từ giá trị cũ. */
export function CountUp({ value, locale = 'vi-VN', duration = 1.1, delay = 0.45 }) {
  const ref = useRef(null);
  const previous = useRef(null);
  const end = Number(value) || 0;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const format = (n) => Math.round(n).toLocaleString(locale);
    if (prefersReducedMotion()) {
      el.textContent = format(end);
      previous.current = end;
      return undefined;
    }
    const first = previous.current === null;
    const state = { n: first ? 0 : previous.current };
    el.textContent = format(state.n);
    const tween = gsap.to(state, {
      n: end,
      duration: first ? duration : 0.6,
      delay: first ? delay : 0,
      ease: 'power2.out',
      onUpdate: () => { el.textContent = format(state.n); },
      onComplete: () => { previous.current = end; },
    });
    return () => { tween.kill(); previous.current = end; el.textContent = format(end); };
  }, [end, locale, duration, delay]);

  return <span ref={ref}>{end.toLocaleString(locale)}</span>;
}

/**
 * Hiệu ứng mở màn hình Tổng quan. `scopeRef` trỏ tới phần tử bọc;
 * các selector bên dưới chỉ tìm trong phạm vi này.
 */
export function useDashboardMotion(scopeRef) {
  useLayoutEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return undefined;
    const mm = gsap.matchMedia(scope);

    mm.add(NO_PREF, () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.welcome-line > *', { y: -10, autoAlpha: 0, duration: 0.45, stagger: 0.08 })
        .from('.hero-card', { y: 26, autoAlpha: 0, duration: 0.7 }, 0.05)
        .from('.hero-copy > *', { y: 18, autoAlpha: 0, duration: 0.55, stagger: 0.07 }, 0.2)
        .from('.art-sun', { scale: 0.6, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.5)' }, 0.25)
        .from('.art-book', { y: 34, autoAlpha: 0, duration: 0.8 }, 0.35)
        .from('.art-label, .art-scribble, .art-spark', { scale: 0.7, autoAlpha: 0, duration: 0.5, stagger: 0.08, ease: 'back.out(2)' }, 0.6)
        .from('.hero-paper-note', { y: -14, autoAlpha: 0, duration: 0.6, ease: 'back.out(1.7)' }, 0.55)
        .from('.stat-strip', { y: 16, autoAlpha: 0, duration: 0.5 }, 0.55)
        .from('.stat-cell', { y: 12, autoAlpha: 0, duration: 0.45, stagger: 0.07 }, 0.65)
        .from('.section-heading', { y: 14, autoAlpha: 0, duration: 0.5 }, 0.8)
        .from('.subject-card', { y: 30, autoAlpha: 0, duration: 0.65, stagger: 0.1 }, 0.9)
        .from('.subject-card .progress-track i', { scaleX: 0, transformOrigin: 'left center', duration: 0.9, stagger: 0.1, ease: 'power3.inOut' }, 1.2)
        .from('.lower-grid > *', { y: 24, autoAlpha: 0, duration: 0.6, stagger: 0.12 }, 1.1)
        .from('.lesson-row', { x: -14, autoAlpha: 0, duration: 0.45, stagger: 0.08 }, 1.3)
        .from('.integration-note', { y: 12, autoAlpha: 0, duration: 0.5 }, 1.45);

      // Chuyển động nền, rất nhẹ: mặt trời thở, lá bay, ghi chú nghiêng.
      gsap.to('.art-sun', { scale: 1.06, duration: 3.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.2 });
      gsap.to('.art-leaf.leaf-one', { y: -9, rotation: 7, duration: 3.1, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to('.art-leaf.leaf-two', { y: 8, rotation: -9, duration: 3.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to('.art-spark', { rotation: 360, duration: 18, repeat: -1, ease: 'none', transformOrigin: '50% 50%' });
      gsap.to('.focus-scribble', { rotation: 14, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' });

      return () => tl.kill();
    });

    return () => mm.revert();
  }, [scopeRef]);
}

/** Nghiêng 3D nhẹ theo con trỏ cho thẻ (chỉ trên thiết bị có chuột). */
export function useTilt(ref, { max = 5, lift = 3 } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const mm = gsap.matchMedia();
    mm.add(`(hover: hover) and (pointer: fine) and ${NO_PREF}`, () => {
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3.out' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3.out' });
      const y = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
      gsap.set(el, { transformPerspective: 900 });
      const move = (event) => {
        const box = el.getBoundingClientRect();
        const px = (event.clientX - box.left) / box.width - 0.5;
        const py = (event.clientY - box.top) / box.height - 0.5;
        ry(px * max * 2);
        rx(-py * max * 2);
        y(-lift);
      };
      const leave = () => { rx(0); ry(0); y(0); };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
        gsap.set(el, { clearProps: 'transform' });
      };
    });
    return () => mm.revert();
  }, [ref, max, lift]);
}

/** Nút "từ tính": nhích nhẹ về phía con trỏ khi rê chuột lại gần. */
export function useMagnet(ref, strength = 0.22) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const mm = gsap.matchMedia();
    mm.add(`(hover: hover) and (pointer: fine) and ${NO_PREF}`, () => {
      const x = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
      const y = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });
      const move = (event) => {
        const box = el.getBoundingClientRect();
        x((event.clientX - (box.left + box.width / 2)) * strength);
        y((event.clientY - (box.top + box.height / 2)) * strength);
      };
      const leave = () => { x(0); y(0); };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
        gsap.set(el, { clearProps: 'transform' });
      };
    });
    return () => mm.revert();
  }, [ref, strength]);
}
