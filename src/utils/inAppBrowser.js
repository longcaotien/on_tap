const IN_APP_RULES = [
  {
    name: 'Zalo',
    pattern: /Zalo|ZaloTheme/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở bằng trình duyệt (Chrome / Safari).'],
  },
  {
    name: 'Messenger',
    pattern: /FB_IAB\/MESSENGER|FBAN\/Messenger|Messenger|Orca-Android/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở trong trình duyệt bên ngoài.'],
  },
  {
    name: 'Facebook',
    pattern: /FBAN|FBAV|FB_IAB|FBIOS|FB4A|FBMD/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở trong trình duyệt bên ngoài.'],
  },
  {
    name: 'Instagram',
    pattern: /Instagram/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở trong trình duyệt.'],
  },
  {
    name: 'TikTok',
    pattern: /TikTok|BytedanceWebview|musical_ly|\btrill\b|Aweme/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở trong trình duyệt.'],
  },
  {
    name: 'Threads',
    pattern: /Barcelona/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở trong trình duyệt.'],
  },
  {
    name: 'Telegram',
    pattern: /Telegram/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở trong Chrome / Safari.'],
  },
  {
    name: 'Viber',
    pattern: /Viber/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở trong trình duyệt.'],
  },
  {
    name: 'LINE',
    pattern: /\bLine\//i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc dưới bên phải → chọn Mở bằng trình duyệt mặc định.'],
  },
  {
    name: 'WeChat',
    pattern: /MicroMessenger/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở trong trình duyệt.'],
  },
  {
    name: 'X (Twitter)',
    pattern: /Twitter/i,
    steps: ['Bấm biểu tượng chia sẻ /', '•••', '→ chọn Mở trong trình duyệt (Chrome / Safari).'],
  },
  {
    name: 'Snapchat',
    pattern: /Snapchat/i,
    steps: ['Bấm biểu tượng', '•••', 'ở góc trên bên phải → chọn Mở trong trình duyệt.'],
  },
];

const DEFAULT_STEPS = [
  'Bấm menu',
  '•••',
  'hoặc nút Chia sẻ → chọn Mở bằng trình duyệt (Chrome / Safari), hoặc dán link đã sao chép.',
];

function detectPlatform(ua, navigatorPlatform = '', maxTouchPoints = 0) {
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Mac/i.test(navigatorPlatform) && maxTouchPoints > 1) return 'ios';
  return 'desktop';
}

export function detectInAppBrowser(userAgent, navigatorPlatform, maxTouchPoints) {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const ua = userAgent ?? nav?.userAgent ?? '';
  const platformName = navigatorPlatform ?? nav?.platform ?? '';
  const touchPoints = maxTouchPoints ?? nav?.maxTouchPoints ?? 0;
  const platform = detectPlatform(ua, platformName, touchPoints);

  for (const rule of IN_APP_RULES) {
    if (rule.pattern.test(ua)) {
      return { isInApp: true, appName: rule.name, platform, steps: rule.steps };
    }
  }

  const isAndroidWebView = platform === 'android' && (
    /\bwv\b/i.test(ua) ||
    (/Version\/[\d.]+/i.test(ua) && /Chrome\/[\d.]+/i.test(ua) && !/SamsungBrowser|EdgA|OPR|Firefox|CocCoc/i.test(ua))
  );
  const isIosWebView = platform === 'ios' &&
    /AppleWebKit/i.test(ua) &&
    !/Safari/i.test(ua) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|CocCoc/i.test(ua);

  if (isAndroidWebView || isIosWebView) {
    return { isInApp: true, appName: 'trình duyệt nhúng', platform, steps: DEFAULT_STEPS };
  }

  return { isInApp: false, appName: '', platform, steps: DEFAULT_STEPS };
}

export function getExternalBrowserUrl(rawUrl, platform) {
  if (platform !== 'android' || !rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    const scheme = parsed.protocol.slice(0, -1);
    const target = `${parsed.host}${parsed.pathname}${parsed.search}`;
    const fallback = encodeURIComponent(parsed.href);
    return `intent://${target}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
  } catch {
    return '';
  }
}

export function isInAppAuthError(error) {
  const code = String(error?.code || '');
  const message = String(error?.message || '');
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported' ||
    /disallowed_useragent|popup-blocked|operation-not-supported|web-storage-unsupported/i.test(`${code} ${message}`)
  );
}

export async function copyTextToClipboard(text) {
  if (!text) return false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted WebViews (Zalo, Messenger, iOS WKWebView)
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return Boolean(copied);
  } catch {
    return false;
  }
}
