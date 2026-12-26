/* eslint-disable react-refresh/only-export-components */
/*
 * Hộp thoại xác nhận trong ứng dụng.
 *
 * Vì sao không dùng window.confirm: trên trình duyệt nhúng (Zalo, Messenger,
 * Facebook, TikTok…) và một số bản Safari, window.confirm() bị chặn và luôn
 * trả về false. Khi đó nút "Xóa"/"Tạm đóng" trông như bấm không có phản ứng.
 *
 * Hộp thoại này được render qua portal vào <body> nên không bị ảnh hưởng bởi
 * các phần tử cha có transform (transform tạo containing block cho position:fixed).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const resolverRef = useRef(null);
  const okButtonRef = useRef(null);

  const close = useCallback((value) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setRequest(null);
    if (resolve) resolve(value);
  }, []);

  const confirm = useCallback((options) => new Promise((resolve) => {
    // Nếu đang có hộp thoại khác chờ, đóng nó trước để không treo promise cũ.
    if (resolverRef.current) {
      const previous = resolverRef.current;
      resolverRef.current = null;
      previous(false);
    }
    resolverRef.current = resolve;
    const base = typeof options === 'string' ? { message: options } : (options || {});
    setRequest({
      title: base.title || 'Xác nhận thao tác',
      message: base.message || '',
      confirmLabel: base.confirmLabel || 'Đồng ý',
      cancelLabel: base.cancelLabel || 'Hủy',
      tone: base.tone === 'danger' ? 'danger' : 'default',
    });
  }), []);

  useEffect(() => {
    if (!request) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); close(false); }
      else if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); close(true); }
    };
    window.addEventListener('keydown', onKeyDown, true);
    const focusTimer = window.setTimeout(() => okButtonRef.current?.focus(), 60);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.clearTimeout(focusTimer);
    };
  }, [request, close]);

  const value = useMemo(() => ({ confirm }), [confirm]);

  return <ConfirmContext.Provider value={value}>
    {children}
    {request && createPortal(
      <div
        className="confirm-backdrop"
        role="presentation"
        onMouseDown={(event) => { if (event.target === event.currentTarget) close(false); }}
      >
        <div className={`confirm-card ${request.tone}`} role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby={request.message ? 'confirm-message' : undefined}>
          <h2 id="confirm-title">{request.title}</h2>
          {request.message && <p id="confirm-message">{request.message}</p>}
          <div className="confirm-actions">
            <button type="button" className="confirm-cancel" onClick={() => close(false)}>{request.cancelLabel}</button>
            <button type="button" className="confirm-ok" ref={okButtonRef} onClick={() => close(true)}>{request.confirmLabel}</button>
          </div>
        </div>
      </div>,
      document.body,
    )}
  </ConfirmContext.Provider>;
}

/**
 * `await confirm({ title, message, confirmLabel, tone })` → true/false.
 * Luôn bấm được trong mọi trình duyệt, kể cả WebView trong ứng dụng chat.
 */
export function useConfirm() {
  const context = useContext(ConfirmContext);
  return context ? context.confirm : async (options) => {
    const message = typeof options === 'string' ? options : options?.message || 'Xác nhận thao tác?';
    return typeof window !== 'undefined' ? window.confirm(message) : false;
  };
}
