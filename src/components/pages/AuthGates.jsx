import { ArrowRight, BookOpen, CircleHelp, LockKeyhole, ShieldCheck, X } from 'lucide-react';
import { ModalPortal } from '../ui/ModalPortal.jsx';
import { InAppBrowserNotice } from '../ui/InAppBrowserNotice.jsx';

export function AccessStatusPage({ message }) {
  return (
    <div className="access-gate-page">
      <div className="access-gate-card">
        <div className="login-mark"><LockKeyhole size={23} /></div>
        <span className="eyebrow">GÓC ÔN TẬP</span>
        <h1>{message}</h1>
        <p>Vui lòng chờ trong giây lát.</p>
      </div>
    </div>
  );
}

export function AccessDeniedPage({ email, blocked, inAppBrowser, showBrowserGuide, onToast, onLogin, onLogout }) {
  const needsExternalBrowser = !email && (inAppBrowser?.isInApp || showBrowserGuide);
  return (
    <div className="access-gate-page">
      <div className="access-gate-card">
        <div className="login-mark"><LockKeyhole size={23} /></div>
        <span className="eyebrow">GIỚI HẠN TRUY CẬP</span>
        <h1>{blocked ? 'Tài khoản này đang bị chặn.' : 'Trang chỉ dành cho email được duyệt.'}</h1>
        <p>{email ? `Tài khoản hiện tại: ${email}.` : 'Hãy đăng nhập Google bằng email nằm trong danh sách được phép.'}</p>
        {needsExternalBrowser && <InAppBrowserNotice browser={inAppBrowser} forced={showBrowserGuide} onToast={onToast} />}
        {email ? (
          <button className="outline-button" onClick={onLogout}>Đăng xuất / đổi tài khoản</button>
        ) : (
          <button className={needsExternalBrowser ? 'outline-button' : 'primary-button'} onClick={onLogin}>
            {needsExternalBrowser ? 'Vẫn thử đăng nhập Google' : 'Đăng nhập Google'} <ArrowRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

export function AdminLockPage({ onHome, onLogin }) {
  return (
    <div className="admin-lock-page">
      <div className="admin-lock-mark"><ShieldCheck size={26} /></div>
      <span className="eyebrow">KHU VỰC RIÊNG</span>
      <h1>Trang quản trị</h1>
      <p>Đăng nhập bằng tài khoản quản trị để tiếp tục. Trang này không xuất hiện trong menu học tập.</p>
      <button className="primary-button" onClick={onLogin}>Đăng nhập quản trị <ArrowRight size={15} /></button>
      <button className="text-link" onClick={onHome}>Quay về trang học <ArrowRight size={14} /></button>
    </div>
  );
}

export function LoginModal({ onClose, onGoogle, onPreview, preview, error, inAppBrowser, showBrowserGuide, onToast }) {
  const needsExternalBrowser = Boolean(inAppBrowser?.isInApp || showBrowserGuide);
  return (
    <ModalPortal onClose={onClose}>
      <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
        <div className="login-modal modal-card" role="dialog" aria-modal="true" aria-labelledby="login-modal-title">
          <button className="modal-close" onClick={onClose} aria-label="Đóng"><X size={19} /></button>
          <div className="login-mark"><BookOpen size={24} /></div>
          <span className="eyebrow">CHÀO MỪNG BẠN TRỞ LẠI</span>
          <h2 id="login-modal-title">Mở trang học<br /><em>theo cách của bạn.</em></h2>
          <p>Đăng nhập bằng Gmail/Google để vào khu vực kiểm tra và ôn tập.</p>
          {needsExternalBrowser && <InAppBrowserNotice browser={inAppBrowser} forced={showBrowserGuide} onToast={onToast} />}
          <button className={needsExternalBrowser ? 'google-button google-button-muted' : 'google-button'} onClick={onGoogle}>
            <span className="google-g">G</span>
            {needsExternalBrowser ? 'Vẫn thử đăng nhập Google' : 'Tiếp tục với Google'}
            <ArrowRight size={16} />
          </button>
          {preview && (
            <>
              <div className="login-separator"><span />hoặc<span /></div>
              <button className="preview-login" onClick={onPreview}>Dùng bản xem trước quản trị <ArrowRight size={15} /></button>
            </>
          )}
          {error && <div className="auth-error"><CircleHelp size={16} /><span>{error}</span></div>}
          <div className="login-foot"><LockKeyhole size={13} /> Đăng nhập thật yêu cầu cấu hình Firebase của bạn.</div>
        </div>
      </div>
    </ModalPortal>
  );
}
