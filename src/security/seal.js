// Dấu niêm phong cho dữ liệu lưu trên máy: ứng dụng ghi dữ liệu thì ghi luôn dấu.
// Sửa tay bằng Console / tab Application sẽ làm dấu lệch.
const sealKey = (key) => `${key}#seal`;

function hash(text) {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  return (value >>> 0).toString(36);
}

export function seal(key, serialized) {
  localStorage.setItem(sealKey(key), hash(serialized));
}

export function isBroken(key) {
  try {
    const data = localStorage.getItem(key);
    const mark = localStorage.getItem(sealKey(key));
    // Chưa có dấu (người dùng cũ) hoặc đã xóa dữ liệu thì không tính là vi phạm.
    return data !== null && mark !== null && mark !== hash(data);
  } catch { return false; }
}
