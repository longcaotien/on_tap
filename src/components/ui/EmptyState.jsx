export function EmptyNotice({ text }) {
  return (
    <div className="empty-notice">
      <span aria-hidden="true">✳</span>
      <p>{text}</p>
    </div>
  );
}
