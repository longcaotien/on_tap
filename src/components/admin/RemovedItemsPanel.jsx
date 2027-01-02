import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';

export function RemovedItemsPanel({ title, items = [], onRestore }) {
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  if (!items.length) return null;

  async function restore(item) {
    setBusyId(item.id);
    setError('');
    try { await onRestore(item); }
    catch (restoreError) { setError(restoreError.message || 'Không khôi phục được mục này.'); }
    finally { setBusyId(''); }
  }

  return (
    <div className="admin-removed-panel">
      <div className="admin-removed-head">
        <div>
          <span className="eyebrow">THÙNG RÁC</span>
          <h4>{title} ({items.length})</h4>
          <p>Đã ẩn khỏi website. Bấm “Khôi phục” để dùng lại.</p>
        </div>
      </div>
      {error && <p className="admin-cloud-error">{error}</p>}
      <div className="admin-list">
        {items.map((item) => (
          <div className="admin-row is-removed" key={item.id}>
            <span className="admin-row-icon gray"><Trash2 size={17} /></span>
            <div className="admin-row-main">
              <strong>{item.title}</strong>
              <small>{item.subtitle || item.detail || item.id}</small>
            </div>
            <button
              className="outline-button"
              disabled={busyId === item.id}
              onClick={() => restore(item)}
            >
              <RotateCcw size={14} /> {busyId === item.id ? 'Đang khôi phục…' : 'Khôi phục'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
