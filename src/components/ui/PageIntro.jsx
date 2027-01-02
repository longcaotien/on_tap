export function PageIntro({ tag, title, body, action }) {
  return (
    <div className="page-intro">
      <div>
        <span className="eyebrow">{tag}</span>
        <h1>{title}</h1>
        <p>{body}</p>
      </div>
      {action && <div className="intro-action">{action}</div>}
    </div>
  );
}
