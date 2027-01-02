/**
 * React Bits-inspired SoftAurora (paper-friendly warm ambient backdrop).
 * Pure CSS GPU-composited radial orbs + architectural faint grid.
 */
export function SoftAurora({ className = '' }) {
  return (
    <div className={`rb-soft-aurora ${className}`.trim()} aria-hidden="true">
      <div className="rb-aurora-orb rb-aurora-orb--one" />
      <div className="rb-aurora-orb rb-aurora-orb--two" />
      <div className="rb-aurora-orb rb-aurora-orb--three" />
      <div className="rb-aurora-grid" />
    </div>
  );
}
