import { useEffect, useState } from 'react';
import { Check, LockKeyhole, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { ADMIN_EMAIL, validEmailAddress } from '../../config/constants.js';

function EmailAccessList({ title, description, items, type, onRemove }) {
  return (
    <div className="access-list-card">
      <div>
        <h4>{title} <span>{items.length}</span></h4>
        <small>{description}</small>
      </div>
      {items.length ? (
        <ul>
          {items.map((email) => (
            <li key={email}>
              <span>{email}</span>
              <button className="row-action danger" title="Xóa email" aria-label={`Xóa ${email}`} onClick={() => onRemove(type, email)}>
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="access-empty">Danh sách đang trống.</p>
      )}
    </div>
  );
}

export function AccessControlPanel({ policy, entries = [], ready, loadError, onSave }) {
  const [mode, setMode] = useState(policy.mode);
  const [allowedEmails, setAllowedEmails] = useState(() => entries.filter((entry) => entry.decision === 'allow').map((entry) => entry.email));
  const [blockedEmails, setBlockedEmails] = useState(() => entries.filter((entry) => entry.decision === 'block').map((entry) => entry.email));
  const [emailInput, setEmailInput] = useState('');
  const [listTarget, setListTarget] = useState('blocked');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setMode(policy.mode);
    setAllowedEmails(entries.filter((entry) => entry.decision === 'allow').map((entry) => entry.email));
    setBlockedEmails(entries.filter((entry) => entry.decision === 'block').map((entry) => entry.email));
  }, [policy, entries]);

  function addEmail(event) {
    event.preventDefault();
    const list = emailInput.split(/[\s,;]+/).map((email) => email.trim()).filter(Boolean);
    if (!list.length || list.some((email) => !validEmailAddress(email) || email.length > 254)) {
      setError('Nhập địa chỉ email hợp lệ (có thể phân cách nhiều email bằng dấu phẩy).');
      return;
    }
    if (listTarget === 'blocked' && list.some((email) => email.toLowerCase() === ADMIN_EMAIL)) {
      setError('Không thể thêm email quản trị viên vào danh sách chặn.');
      return;
    }
    const current = listTarget === 'allowed' ? allowedEmails : blockedEmails;
    const merged = [...new Map([...current, ...list].map((email) => [email.toLowerCase(), email])).values()];
    if (merged.length > 500) {
      setError('Mỗi danh sách tối đa 500 email.');
      return;
    }
    (listTarget === 'allowed' ? setAllowedEmails : setBlockedEmails)(merged);
    setEmailInput('');
    setError('');
    setNotice(`${list.length} email đã thêm vào bản nháp. Nhấn Lưu chính sách để áp dụng.`);
  }

  async function save() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await onSave({ mode, allowedEmails, blockedEmails });
      setNotice('Đã lưu chính sách truy cập lên Firestore.');
    } catch (saveError) {
      setError(saveError.message || 'Không thể lưu danh sách.');
    } finally {
      setSaving(false);
    }
  }

  function removeEmail(target, email) {
    (target === 'allowed' ? setAllowedEmails : setBlockedEmails)((current) => current.filter((entry) => entry !== email));
  }

  return (
    <section className="access-control-panel">
      <div className="admin-table-head">
        <div>
          <span className="eyebrow">EMAIL ACCESS</span>
          <h3>Quản lý quyền truy cập</h3>
        </div>
        <button className="primary-button" onClick={save} disabled={saving || !ready || Boolean(loadError)}>
          <Check size={15} /> {saving ? 'Đang lưu…' : 'Lưu chính sách'}
        </button>
      </div>
      <div className="access-warning">
        <ShieldCheck size={17} />
        <div>
          <b>Giới hạn trên GitHub Pages</b>
          <p>
            Danh sách đầy đủ chỉ quản trị viên đọc được qua Firestore Rules. Tuy vậy, chặn giao diện phía client không thay thế được bảo mật máy chủ hay chặn IP.
          </p>
        </div>
      </div>
      {loadError && <div className="admin-cloud-error">{loadError}</div>}
      <fieldset className="access-mode-fieldset">
        <legend>Ai được vào trang?</legend>
        <label className={`access-mode-option ${mode === 'all' ? 'selected' : ''}`}>
          <input type="radio" name="access-mode" checked={mode === 'all'} onChange={() => setMode('all')} />
          <span>
            <b>Cho tất cả mọi người</b>
            <small>Email trong danh sách chặn bị ẩn giao diện.</small>
          </span>
        </label>
        <label className={`access-mode-option ${mode === 'allowlist' ? 'selected' : ''}`}>
          <input type="radio" name="access-mode" checked={mode === 'allowlist'} onChange={() => setMode('allowlist')} />
          <span>
            <b>Chỉ email trong danh sách cho phép</b>
            <small>Người học cần đăng nhập Google bằng đúng email đã duyệt. Danh sách chặn luôn được ưu tiên.</small>
          </span>
        </label>
      </fieldset>
      <form className="access-add-form" onSubmit={addEmail}>
        <label htmlFor="access-email-input">Thêm email</label>
        <div>
          <select aria-label="Chọn danh sách" value={listTarget} onChange={(event) => setListTarget(event.target.value)}>
            <option value="blocked">Chặn email</option>
            <option value="allowed">Cho phép email</option>
          </select>
          <input id="access-email-input" type="text" value={emailInput} onChange={(event) => setEmailInput(event.target.value)} placeholder="hocvien@example.com" autoComplete="off" />
          <button className="outline-button" type="submit"><Plus size={15} /> Thêm</button>
        </div>
        <small>Có thể nhập nhiều email, cách nhau bằng dấu phẩy hoặc dấu cách.</small>
      </form>
      {error && <div className="auth-error">{error}</div>}
      {notice && <div className="access-success">{notice}</div>}
      <div className="access-lists-grid">
        <EmailAccessList title="Email bị chặn" description="Các tài khoản này sẽ thấy màn hình hạn chế." items={blockedEmails} type="blocked" onRemove={removeEmail} />
        <EmailAccessList title="Email được cho phép" description={mode === 'allowlist' ? 'Chỉ các email này được vào khi bật giới hạn.' : 'Chỉ có hiệu lực khi chọn chế độ danh sách cho phép.'} items={allowedEmails} type="allowed" onRemove={removeEmail} />
      </div>
      <p className="access-admin-note">
        <LockKeyhole size={14} /> Tài khoản quản trị viên luôn được miễn chặn. Thay đổi chỉ áp dụng sau khi nhấn “Lưu chính sách”.
      </p>
    </section>
  );
}
