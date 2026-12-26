// Thu tín hiệu F12 / sửa trang và gửi cho Worker. Không chứa khóa bí mật nào.
const TRUSTED_HOSTS = /(^|\.)(google\.com|gstatic\.com|googleapis\.com|googletagmanager\.com|firebaseapp\.com|firebaseio\.com|firebasedatabase\.app)$/;

export function startAntiCheat({ url, user, onBanned }) {
  const events = [];
  const seen = new Set();
  let timer;

  async function send() {
    try {
      const response = await fetch(url, {
        method: 'POST',
        keepalive: true,
        headers: { Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ events }),
      });
      if (response.ok && (await response.json()).banned) onBanned();
    } catch { /* Máy chủ không phản hồi: không làm gián đoạn việc học. */ }
  }

  // Mỗi loại tín hiệu chỉ báo một lần trong một phiên để tránh tốn lượt gọi AI.
  function report(type, detail) {
    if (seen.has(type)) return;
    seen.add(type);
    events.push({ type, detail, at: Date.now() });
    window.clearTimeout(timer);
    timer = window.setTimeout(send, 800);
  }

  const onKey = (event) => {
    const key = event.code;
    const combo = (event.ctrlKey && event.shiftKey) || (event.metaKey && event.altKey);
    if (key === 'F12' || (combo && ['KeyI', 'KeyJ', 'KeyC'].includes(key))) report('devtools_key', key);
  };

  const size = () => ({ iw: window.innerWidth, ih: window.innerHeight, ow: window.outerWidth, oh: window.outerHeight, dpr: window.devicePixelRatio });
  let last = size();
  const onResize = () => {
    const next = size();
    const sameWindow = next.ow === last.ow && next.oh === last.oh && next.dpr === last.dpr;
    const desktop = window.matchMedia('(pointer: fine)').matches;
    if (desktop && sameWindow && (last.iw - next.iw > 200 || last.ih - next.ih > 200)) {
      report('devtools_resize', `${last.iw}x${last.ih} -> ${next.iw}x${next.ih}`);
    }
    last = next;
  };

  const observer = new MutationObserver((mutations) => {
    for (const { addedNodes } of mutations) {
      for (const node of addedNodes) {
        if (node.nodeName !== 'SCRIPT' || !node.src) continue;
        const source = new URL(node.src, window.location.href);
        if (!source.protocol.startsWith('http') || source.origin === window.location.origin || TRUSTED_HOSTS.test(source.hostname)) continue;
        report('script_injected', source.origin);
      }
    }
  });

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', onResize);
  observer.observe(document.documentElement, { childList: true, subtree: true });

  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', onResize);
    observer.disconnect();
  };
}
