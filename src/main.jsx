import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { MotionProvider } from './motion/index.jsx';
import { ConfirmProvider } from './ui/confirm.jsx';

import './styles/tokens.css';
import './styles/reactbits.css';
import './styles/layout.css';
import './styles/pages.css';
import './styles/practice.css';
import './styles/admin.css';

class AppErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, details) {
    console.error('Study app crashed while rendering', error, details);
    const root = document.getElementById('root');
    if (root) root.dataset.appMounted = 'true';
  }

  recover = (clearLocalData = false) => {
    if (clearLocalData) {
      try {
        [
          'ontap-hub-subjects-v1',
          'ontap-hub-lessons-v1',
          'ontap-hub-progress-v1',
          'ontap-hub-practice-state-v1',
        ].forEach((key) => localStorage.removeItem(key));
      } catch (error) {
        console.warn('Could not clear local study data', error);
      }
    }
    window.location.reload();
  };

  componentDidMount() {
    const root = document.getElementById('root');
    if (root) root.dataset.appMounted = 'true';
  }

  render() {
    if (this.state.error) {
      return (
        <main className="fatal-screen" role="alert">
          <div className="fatal-mark">✳</div>
          <span className="eyebrow">GÓC ÔN TẬP · KHÔNG TẢI ĐƯỢC</span>
          <h1>Ứng dụng gặp trục trặc.</h1>
          <p>
            Thử tải lại trang. Nếu lỗi vẫn còn, khôi phục dữ liệu cục bộ sẽ xóa tiến độ và tùy chỉnh trên thiết bị này, rồi tải lại dữ liệu gốc.
          </p>
          <div className="fatal-actions">
            <button onClick={() => this.recover(false)}>Tải lại trang</button>
            <button className="secondary" onClick={() => this.recover(true)}>Khôi phục dữ liệu cục bộ</button>
          </div>
          <details>
            <summary>Thông tin lỗi để hỗ trợ</summary>
            <code>{String(this.state.error?.stack || this.state.error?.message || this.state.error)}</code>
          </details>
        </main>
      );
    }
    return this.props.children;
  }
}

const root = document.getElementById('root');
if (root) {
  root.dataset.appMounted = 'true';
  const currentUrl = new URL(window.location.href);
  if (currentUrl.searchParams.has('_boot')) {
    currentUrl.searchParams.delete('_boot');
    window.history.replaceState({}, '', currentUrl.href);
  }
  createRoot(root).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <ConfirmProvider>
          <MotionProvider>
            <App />
          </MotionProvider>
        </ConfirmProvider>
      </AppErrorBoundary>
    </React.StrictMode>,
  );
}
