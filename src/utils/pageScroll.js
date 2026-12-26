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
