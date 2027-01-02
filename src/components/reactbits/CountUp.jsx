import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';

/**
 * React Bits-inspired CountUp with tabular numerals.
 */
export function CountUp({ value, locale = 'vi-VN', duration = 0.85, delay = 0.12 }) {
  const ref = useRef(null);
  const previous = useRef(null);
  const end = Number(value) || 0;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const format = (n) => Math.round(n).toLocaleString(locale);
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      el.textContent = format(end);
      previous.current = end;
      return undefined;
    }
    const first = previous.current === null;
    const state = { n: first ? 0 : previous.current };
    el.textContent = format(state.n);
    const tween = gsap.to(state, {
      n: end,
      duration: first ? duration : 0.45,
      delay: first ? delay : 0,
      ease: 'power2.out',
      onUpdate: () => { el.textContent = format(state.n); },
      onComplete: () => { previous.current = end; },
    });
    return () => {
      tween.kill();
      previous.current = end;
      el.textContent = format(end);
    };
  }, [end, locale, duration, delay]);

  return <span ref={ref} className="tabular-nums">{end.toLocaleString(locale)}</span>;
}
