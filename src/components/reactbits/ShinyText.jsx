/**
 * React Bits-inspired ShinyText.
 * Subtle warm light sheen across kicker labels/badges.
 */
export function ShinyText({ children, className = '' }) {
  return <span className={`rb-shiny-text ${className}`.trim()}>{children}</span>;
}
