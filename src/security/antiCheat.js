// Thu tín hiệu sửa đổi / can thiệp vào trang và gửi cho Worker. Mở F12 không bị tính.
import { isBroken } from './seal.js';

const TRUSTED_HOSTS = /(^|\.)(google\.com|gstatic\.com|googleapis\.com|googletagmanager\.com|firebaseapp\.com|firebaseio\.com|firebasedatabase\.app)$/;

// Các nút trả lời câu hỏi. Người thật bấm thì event.isTrusted = true; script gọi .click() thì false.
const ANSWER_CONTROLS = '.answer-option, .tf-choices button, .check-answer-button';

export function startAntiCheat({ url, user, sealedKeys, onBanned }) {
  const events = [];
  const seen = new Set();
  let timer;
  let retries = 0;
  let stopped = false;

  async function send() {
    try {
      const response = await fetch(url, {
        method: 'POST',
        keepalive: true,
        headers: { Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ events }),
      });
      if (!response.ok) throw new Error(`security ${response.status}`);
      if ((await response.json()).banned) onBanned();
      retries = 0;
    } catch {
      // Gửi lỗi thì thử lại tối đa 3 lần; không làm gián đoạn việc học.
      if (!stopped && retries < 3) {
        retries += 1;
        window.clearTimeout(timer);
        timer = window.setTimeout(send, retries * 5000);
      }
    }
  }

  // Mỗi loại tín hiệu chỉ báo một lần trong một phiên để tránh tốn lượt gọi AI.
  function report(type, detail) {
    if (seen.has(type)) return;
    seen.add(type);
    events.push({ type, detail, at: Date.now() });
    window.clearTimeout(timer);
    timer = window.setTimeout(send, 800);
  }

  // Chặn ở window (pha capture) nên đáp án không được ghi nhận, kể cả khi máy chủ lỗi.
  const onClick = (event) => {
    if (event.isTrusted || !event.target.closest?.(ANSWER_CONTROLS)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    report('bot_click', 'script tự bấm đáp án');
  };
  window.addEventListener('click', onClick, true);

  const observer = new MutationObserver((mutations) => {
    for (const { addedNodes } of mutations) {
      // Xét cả script nằm bên trong thẻ bọc nó.
      const scripts = [...addedNodes].flatMap((added) => (added.nodeName === 'SCRIPT' ? [added] : [...(added.querySelectorAll?.('script') || [])]));
      for (const node of scripts) {
        if (!node.src) {
          if (node.textContent.trim()) report('script_injected', `inline: ${node.textContent.trim().slice(0, 190)}`);
          continue;
        }
        const source = new URL(node.src, window.location.href);
        if (!source.protocol.startsWith('http') || source.origin === window.location.origin || TRUSTED_HOSTS.test(source.hostname)) continue;
        report('script_injected', source.href);
      }
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  // Phải lệch hai lần liên tiếp, để không nhầm lúc tab khác đang ghi dở.
  let suspects = [];
  const checkData = () => {
    const broken = sealedKeys.filter(isBroken);
    const confirmed = broken.filter((key) => suspects.includes(key));
    suspects = broken;
    if (confirmed.length) report('data_tampered', confirmed.join(', '));
  };
  checkData();
  const interval = window.setInterval(checkData, 3000);

  return () => {
    stopped = true;
    window.clearTimeout(timer);
    window.clearInterval(interval);
    observer.disconnect();
    window.removeEventListener('click', onClick, true);
  };
}
