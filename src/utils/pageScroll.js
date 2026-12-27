/*
 * Trợ giúp cuộn trang.
 *
 * Vì sao cần: app khởi tạo OverlayScrollbars cho <body>. Ở chế độ đó,
 * OverlayScrollbars đặt `html[data-overlayscrollbars-body]{overflow:hidden}` và biến
 * <body> thành khung cuộn thật. Khi ấy `window.scrollTo()` và `window.scrollY`
 * không còn tác dụng, khiến các chỗ "cuộn về đầu trang" hoặc "neo lại vị trí câu hỏi"
 * chạy sai → trang giật/nhảy.
 */

function pageScroller() {
  if (typeof document === 'undefined') return null;
  if (document.documentElement.hasAttribute('data-overlayscrollbars-body')) return document.body;
  return document.scrollingElement || document.documentElement || document.body;
}

export function pageScrollTop() {
  if (typeof window === 'undefined') return 0;
  const scroller = pageScroller();
  const fromWindow = Number(window.scrollY || window.pageYOffset || 0) || 0;
  const fromElement = scroller ? Number(scroller.scrollTop || 0) || 0 : 0;
  return Math.max(fromWindow, fromElement);
}

export function scrollPageTo(top, behavior = 'auto') {
  if (typeof window === 'undefined') return;
  const target = Math.max(0, Math.round(Number(top) || 0));
  const scroller = pageScroller();
  const safeBehavior = behavior === 'smooth' ? 'smooth' : 'auto';
  try {
    window.scrollTo({ top: target, behavior: safeBehavior });
  } catch {
    try { window.scrollTo(0, target); } catch { /* Trình duyệt quá cũ: bỏ qua */ }
  }
  if (scroller && scroller !== document.scrollingElement && typeof scroller.scrollTo === 'function') {
    // Chỉ cuộn thêm khi cửa sổ không phải khung cuộn (trường hợp OverlayScrollbars bọc body).
    if (Math.abs(pageScrollTop() - target) > 2) {
      try { scroller.scrollTo({ top: target, behavior: safeBehavior }); } catch { /* bỏ qua */ }
    }
  }
}

export function scrollPageToTop(behavior = 'auto') {
  scrollPageTo(0, behavior);
}

/**
 * Làm tròn vị trí cuộn về số nguyên.
 *
 * Lý do: khi khung cuộn dừng ở vị trí lẻ (ví dụ 431.5px) — chuyện hay xảy ra sau khi
 * trình duyệt chạy cuộn mượt hoặc khi trang bị phóng to (125%/150%) — toàn bộ chữ bên
 * trong được vẽ ở nửa pixel nên trông nhoè cho tới lần cuộn tiếp theo. Đây chính là kiểu
 * "chữ bị mờ sau khi chuyển câu" mà người dùng thấy.
 */
export function snapPageScrollToInteger() {
  if (typeof window === 'undefined') return;
  const scroller = pageScroller();
  if (scroller && typeof scroller.scrollTop === 'number') {
    const top = scroller.scrollTop;
    const left = scroller.scrollLeft;
    const nextTop = Math.round(top);
    const nextLeft = Math.round(left);
    if (nextTop !== top || nextLeft !== left) {
      try { scroller.scrollTo({ top: nextTop, left: nextLeft, behavior: 'instant' }); }
      catch { try { scroller.scrollTop = nextTop; scroller.scrollLeft = nextLeft; } catch { /* bỏ qua */ } }
    }
  }
  const y = Number(window.scrollY || 0);
  const x = Number(window.scrollX || 0);
  if (Number.isFinite(y) && (y !== Math.round(y) || x !== Math.round(x))) {
    try { window.scrollTo({ top: Math.round(y), left: Math.round(x), behavior: 'instant' }); }
    catch { try { window.scrollTo(Math.round(x), Math.round(y)); } catch { /* bỏ qua */ } }
  }
}

/**
 * Sau một lần cuộn mượt, chờ cuộn dừng rồi làm tròn vị trí.
 * Dùng `scrollend` khi trình duyệt hỗ trợ, kèm hẹn giờ dự phòng.
 * Trả về hàm huỷ để không làm tròn nhầm khi người dùng đã cuộn đi nơi khác.
 */
export function snapPageScrollAfterSettle(delay = 700) {
  if (typeof window === 'undefined') return () => {};
  const scroller = pageScroller();
  const host = scroller && scroller !== document.scrollingElement ? scroller : window;
  let finished = false;
  const onEnd = () => window.setTimeout(snapPageScrollToInteger, 24);
  const timer = window.setTimeout(() => {
    if (finished) return;
    finished = true;
    snapPageScrollToInteger();
    host.removeEventListener?.('scrollend', onEnd);
  }, delay);
  try { host.addEventListener?.('scrollend', onEnd, { once: true }); } catch { /* bỏ qua */ }
  return () => {
    finished = true;
    window.clearTimeout(timer);
    host.removeEventListener?.('scrollend', onEnd);
  };
}
