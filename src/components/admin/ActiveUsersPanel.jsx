import { useEffect, useMemo, useState } from 'react';
import { Activity, Search, Trash2 } from 'lucide-react';
import { useConfirm } from '../../ui/confirm.jsx';
import { ADMIN_EMAIL } from '../../config/constants.js';

function sessionTimeMs(entry) {
  const value = entry?.lastSeen;
  if (typeof value?.toMillis === 'function') return value.toMillis();
  if (typeof value?.toDate === 'function') return value.toDate().getTime();
  if (typeof value === 'number') return value;
  return 0;
}

function isSessionRecent(entry, now = Date.now()) {
  const seen = sessionTimeMs(entry);
  return seen > 0 && now - seen <= 130_000 && seen - now < 30_000;
}

function formatLastSeen(entry, now = Date.now()) {
  const seen = sessionTimeMs(entry);
  if (!seen) return 'Chưa có thời gian truy cập';
  const diffSec = Math.max(0, Math.floor((now - seen) / 1000));
  if (diffSec < 15) return 'vừa hoạt động';
  if (diffSec < 60) return `${diffSec} giây trước`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(seen));
}

export function ActiveUsersPanel({ users = [], entries = [], loadError, onSetAccess, onDeleteHistory }) {
  const confirm = useConfirm();
  const [now, setNow] = useState(Date.now());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const decisionMap = useMemo(
    () => new Map(entries.map((entry) => [String(entry.email || '').toLowerCase(), entry.decision])),
    [entries],
  );

  const directory = useMemo(() => {
    const map = new Map();
    for (const session of users) {
      const email = String(session?.email || '').trim();
      if (!email) continue;
      const key = email.toLowerCase();
      const prev = map.get(key);
      if (!prev || sessionTimeMs(session) >= sessionTimeMs(prev)) {
        map.set(key, {
          key, email, sessionId: session.id, page: session.page || '',
          lastSeen: session.lastSeen, online: isSessionRecent(session, now),
          hasSession: true, decision: decisionMap.get(key) || '',
        });
      }
    }
    for (const entry of entries) {
      const email = String(entry?.email || '').trim();
      if (!email) continue;
      const key = email.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key, email, sessionId: '', page: '',
          lastSeen: entry.updatedAt || null, online: false,
          hasSession: false, decision: entry.decision || '',
        });
      }
    }
    return [...map.values()].sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return sessionTimeMs(b) - sessionTimeMs(a);
    });
  }, [users, entries, decisionMap, now]);

  const onlineCount = directory.filter((item) => item.online).length;
  const blockedCount = directory.filter((item) => item.decision === 'block').length;
  const allowedCount = directory.filter((item) => item.decision === 'allow').length;
  const needle = search.trim().toLowerCase();
  const visible = directory.filter((item) => {
    if (needle && !item.email.toLowerCase().includes(needle)) return false;
    if (statusFilter === 'online') return item.online;
    if (statusFilter === 'past') return item.hasSession && !item.online;
    if (statusFilter === 'blocked') return item.decision === 'block';
    if (statusFilter === 'allowed') return item.decision === 'allow';
    return true;
  });

  async function applyDecision(email, decision) {
    setBusyKey(`${email}:${decision}`);
    setError('');
    try { await onSetAccess(email, decision); }
    catch (saveError) { setError(saveError.message || 'Không cập nhật được trạng thái email.'); }
    finally { setBusyKey(''); }
  }

  async function removeHistory(item) {
    if (!item.sessionId) return;
    const confirmed = await confirm({
      title: `Xóa email “${item.email}” khỏi lịch sử?`,
      message: 'Chỉ xóa bản ghi truy cập gần nhất. Danh sách chặn/cho phép (nếu có) vẫn được giữ nguyên.',
      confirmLabel: 'Xóa khỏi lịch sử',
      tone: 'danger',
    });
    if (!confirmed) return;
    setBusyKey(`${item.email}:delete`);
    setError('');
    try { await onDeleteHistory(item.sessionId); }
    catch (removeError) { setError(removeError.message || 'Không xóa được lịch sử email.'); }
    finally { setBusyKey(''); }
  }

  const pageLabels = {
    home: 'Trang chủ',
    practice: 'Đang luyện tập',
    subjects: 'Đang xem môn học',
    schedule: 'Đang xem lịch học',
    stats: 'Đang xem tiến độ',
    admin: 'Đang ở trang quản trị',
  };
  const filters = [
    { id: 'all', label: 'Tất cả', count: directory.length },
    { id: 'online', label: 'Đang online', count: onlineCount },
    { id: 'past', label: 'Đã rời trang', count: directory.filter((u) => u.hasSession && !u.online).length },
    { id: 'blocked', label: 'Đã chặn', count: blockedCount },
    { id: 'allowed', label: 'Cho phép', count: allowedCount },
  ];

  return (
    <section className="active-users-panel">
      <div className="admin-table-head">
        <div>
          <span className="eyebrow">LƯU VĨNH VIỄN TRÊN FIRESTORE</span>
          <h3>{directory.length} email · {onlineCount} đang online</h3>
        </div>
        <span className="active-live-indicator"><i /> CẬP NHẬT TRỰC TIẾP</span>
      </div>
      <p className="active-users-note">
        Mọi tài khoản Google từng đăng nhập đều được giữ lại để bạn dễ tìm kiếm, chặn, bỏ chặn hoặc cấp quyền bất cứ lúc nào.
      </p>
      <div className="user-dir-toolbar">
        <label className="user-dir-search">
          <Search size={15} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo email…" />
        </label>
        <div className="user-dir-filters">
          {filters.map((item) => (
            <button type="button" key={item.id} className={statusFilter === item.id ? 'active' : ''} onClick={() => setStatusFilter(item.id)}>
              {item.label} <span>{item.count}</span>
            </button>
          ))}
        </div>
      </div>
      {loadError && <div className="admin-cloud-error">{loadError}</div>}
      {error && <div className="auth-error">{error}</div>}
      {visible.length ? (
        <div className="active-users-list">
          {visible.map((entry) => {
            const isAdminEmail = entry.key === ADMIN_EMAIL;
            const isBusy = busyKey.startsWith(`${entry.email}:`);
            return (
              <article className={`active-user-row ${entry.online ? 'is-online' : 'is-offline'} ${entry.decision === 'block' ? 'is-blocked' : ''}`} key={entry.key}>
                <div className={`active-user-dot ${entry.online ? 'online' : 'offline'}`} title={entry.online ? 'Đang hoạt động' : 'Ngoại tuyến'} />
                <div className="active-user-info">
                  <b>{entry.email}</b>
                  <span>
                    {entry.hasSession
                      ? `${pageLabels[entry.page] || 'Đã từng vào website'} · ${formatLastSeen(entry, now)}`
                      : 'Trong danh sách quyền truy cập (chưa ghi nhận phiên đăng nhập)'}
                  </span>
                </div>
                <div className="user-row-actions">
                  {isAdminEmail ? (
                    <span className="active-admin-badge">ADMIN</span>
                  ) : (
                    <>
                      {entry.decision === 'block' && <span className="active-blocked-badge">ĐÃ CHẶN</span>}
                      {entry.decision === 'allow' && <span className="active-allowed-badge">CHO PHÉP</span>}
                      {entry.decision === 'block' ? (
                        <button type="button" className="row-action user-action-btn allow" disabled={isBusy} onClick={() => applyDecision(entry.email, 'clear')}>
                          {isBusy ? 'Đang lưu…' : 'Bỏ chặn'}
                        </button>
                      ) : (
                        <button type="button" className="row-action danger user-action-btn" disabled={isBusy} onClick={() => applyDecision(entry.email, 'block')}>
                          {isBusy ? 'Đang lưu…' : 'Chặn'}
                        </button>
                      )}
                      {entry.decision === 'allow' ? (
                        <button type="button" className="row-action user-action-btn" disabled={isBusy} onClick={() => applyDecision(entry.email, 'clear')}>
                          Gỡ phép
                        </button>
                      ) : entry.decision !== 'block' && (
                        <button type="button" className="row-action user-action-btn allow" disabled={isBusy} onClick={() => applyDecision(entry.email, 'allow')}>
                          Cho phép
                        </button>
                      )}
                      {entry.hasSession && (
                        <button type="button" className="row-action danger" disabled={isBusy} title="Xóa khỏi lịch sử đã vào" aria-label={`Xóa lịch sử ${entry.email}`} onClick={() => removeHistory(entry)}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-panel">
          <Activity size={25} />
          <h3>Không có email phù hợp</h3>
          <p>{directory.length ? 'Thử đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.' : 'Danh sách tự động lưu khi người học đăng nhập vào website.'}</p>
        </div>
      )}
    </section>
  );
}
