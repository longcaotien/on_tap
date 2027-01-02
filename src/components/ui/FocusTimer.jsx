import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

const MODES = {
  focus: { label: '25′', seconds: 25 * 60, note: 'Tập trung trọn vẹn 25 phút, không kiểm tra thông báo.' },
  break: { label: '5′', seconds: 5 * 60, note: 'Đứng dậy vươn vai, uống ngụm nước rồi quay lại nhé.' },
};

export function FocusTimer() {
  const [mode, setMode] = useState('focus');
  const [secondsLeft, setSecondsLeft] = useState(MODES.focus.seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const total = MODES[mode].seconds;
  const percent = Math.max(0, Math.min(100, ((total - secondsLeft) / total) * 100));
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const switchMode = (next) => {
    setMode(next);
    setRunning(false);
    setSecondsLeft(MODES[next].seconds);
  };

  const reset = () => {
    setRunning(false);
    setSecondsLeft(MODES[mode].seconds);
  };

  return (
    <div className="focus-card">
      <div className="focus-head">
        <span className="eyebrow">PHIÊN TẬP TRUNG</span>
        <div className="focus-mode-pills" role="tablist" aria-label="Chế độ đồng hồ">
          <button type="button" role="tab" aria-selected={mode === 'focus'} className={mode === 'focus' ? 'active' : ''} onClick={() => switchMode('focus')}>
            25′
          </button>
          <button type="button" role="tab" aria-selected={mode === 'break'} className={mode === 'break' ? 'active' : ''} onClick={() => switchMode('break')}>
            5′
          </button>
        </div>
      </div>

      <div className="focus-clock" aria-live="polite">{mins}:{secs}</div>
      <p>{secondsLeft === 0 ? (mode === 'focus' ? 'Hoàn thành 1 phiên! Chuyển sang nghỉ 5 phút nhé.' : 'Hết giờ nghỉ, sẵn sàng học tiếp nào!') : MODES[mode].note}</p>

      <div className="focus-progress" aria-hidden="true">
        <i style={{ width: `${percent}%` }} />
      </div>

      <div className="focus-controls">
        <button type="button" className="focus-primary-btn" onClick={() => {
          if (secondsLeft === 0) setSecondsLeft(total);
          setRunning((v) => !v);
        }}>
          {running ? <><Pause size={15} /> Tạm dừng</> : <><Play size={15} /> {secondsLeft === total || secondsLeft === 0 ? 'Bắt đầu học' : 'Tiếp tục'}</>}
        </button>
        <button type="button" className="focus-reset-btn" onClick={reset} aria-label="Đặt lại đồng hồ" title="Đặt lại">
          <RotateCcw size={15} />
        </button>
      </div>
    </div>
  );
}
