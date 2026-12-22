/*
 * Thanh cuộn chỉ hiện khi đang cuộn (chỉ cho thiết bị có chuột).
 *  - Trang chính: OverlayScrollbars, nổi trên nội dung và mờ dần.
 *  - Khung cuộn nhỏ (sidebar, hộp thoại…): gắn class .is-scrolling trong lúc cuộn.
 */
import { OverlayScrollbars, ClickScrollPlugin } from 'overlayscrollbars';
import 'overlayscrollbars/overlayscrollbars.css';
import './scrollbar.css';

const HIDE_DELAY = 800;

if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  OverlayScrollbars.plugin(ClickScrollPlugin);
  OverlayScrollbars(document.body, {
    scrollbars: {
      theme: 'os-theme-ontap',
      autoHide: 'scroll',
      autoHideDelay: HIDE_DELAY,
      autoHideSuspend: false,
      clickScroll: true,
    },
  });

  const timers = new WeakMap();
  document.addEventListener('scroll', (event) => {
    const el = event.target;
    if (!(el instanceof Element) || el === document.body || el === document.documentElement) return;
    el.classList.add('is-scrolling');
    clearTimeout(timers.get(el));
    timers.set(el, setTimeout(() => el.classList.remove('is-scrolling'), HIDE_DELAY));
  }, { capture: true, passive: true });
}
