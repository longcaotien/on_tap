import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Smartphone, X } from 'lucide-react';
import { copyTextToClipboard, getExternalBrowserUrl } from '../../utils/inAppBrowser.js';

export function InAppBrowserNotice({ browser, forced = false, variant = 'card', onToast, onDismiss }) {
  const [copyState, setCopyState] = useState('idle');
  const timerRef = useRef(null);
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const externalUrl = getExternalBrowserUrl(currentUrl, browser.platform);
  const label = browser.isInApp ? browser.appName : 'trình duyệt nhúng';
  const targetBrowser = browser.platform === 'ios' ? 'Safari hoặc Chrome' : 'Chrome';

  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);

  async function handleCopy() {
    const ok = await copyTextToClipboard(currentUrl);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (ok) {
      setCopyState('copied');
      onToast?.('Đã sao chép đường dẫn. Hãy dán vào Chrome/Safari.');
      timerRef.current = window.setTimeout(() => setCopyState('idle'), 2400);
    } else {
      setCopyState('manual');
    }
  }

  if (variant === 'banner') {
    return (
      <div className="inapp-banner" role="status">
        <span className="inapp-banner-icon" aria-hidden="true"><Smartphone size={15} /></span>
        <div className="inapp-banner-copy">
          <strong>Bạn đang mở bằng {label}.</strong>{' '}
          <span>Mở bằng {targetBrowser} để đăng nhập Google ổn định.</span>
        </div>
        <div className="inapp-banner-actions">
          {externalUrl && (
            <a className="inapp-btn inapp-btn-primary" href={externalUrl} rel="noopener noreferrer">
              <ExternalLink size={13} /> Mở Chrome
            </a>
          )}
          <button type="button" className={`inapp-btn ${externalUrl ? 'inapp-btn-secondary' : 'inapp-btn-primary'}`} onClick={handleCopy}>
            {copyState === 'copied' ? <><Check size={13} /> Đã sao chép</> : <><Copy size={13} /> Sao chép link</>}
          </button>
          {onDismiss && <button type="button" className="inapp-banner-close" onClick={onDismiss} aria-label="Ẩn thông báo"><X size={14} /></button>}
        </div>
        {copyState === 'manual' && (
          <input className="inapp-manual-url" value={currentUrl} readOnly onFocus={(event) => event.target.select()} aria-label="Đường dẫn trang" />
        )}
      </div>
    );
  }

  return (
    <div className="inapp-card" role="alert">
      <div className="inapp-card-head">
        <span className="inapp-card-icon" aria-hidden="true"><Smartphone size={16} /></span>
        <div>
          <strong>{forced && !browser.isInApp ? 'Không thể đăng nhập Google tại đây' : `Đang mở trong trình duyệt ${label}`}</strong>
          <p>Google chặn đăng nhập trong {label}. Hãy mở trang bằng <b>{targetBrowser}</b> để tiếp tục.</p>
        </div>
      </div>
      <div className="inapp-actions">
        {externalUrl && (
          <a className="inapp-btn inapp-btn-primary" href={externalUrl} rel="noopener noreferrer">
            <ExternalLink size={14} /> Mở bằng Chrome
          </a>
        )}
        <button type="button" className={`inapp-btn ${externalUrl ? 'inapp-btn-secondary' : 'inapp-btn-primary'}`} onClick={handleCopy}>
          {copyState === 'copied' ? <><Check size={14} /> Đã sao chép đường dẫn</> : <><Copy size={14} /> Sao chép đường dẫn</>}
        </button>
      </div>
      {copyState === 'manual' && (
        <input className="inapp-manual-url" value={currentUrl} readOnly onFocus={(event) => event.target.select()} aria-label="Đường dẫn trang" />
      )}
      <div className="inapp-steps">
        <span>{browser.steps[0]}</span>{' '}
        <kbd>{browser.steps[1]}</kbd>{' '}
        <span>{browser.steps[2]}</span>
      </div>
    </div>
  );
}
