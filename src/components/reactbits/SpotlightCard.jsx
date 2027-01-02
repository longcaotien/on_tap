import { useRef } from 'react';

/**
 * React Bits-inspired SpotlightCard.
 * Tracks cursor via CSS custom properties without triggering React re-renders.
 * Measures bounding box lazily on enter/move to prevent layout thrash.
 */
export function SpotlightCard({ as: Tag = 'div', className = '', spotColor, children, ...rest }) {
  const ref = useRef(null);
  const boxRef = useRef(null);

  const handleEnter = () => {
    if (ref.current) boxRef.current = ref.current.getBoundingClientRect();
  };

  const handleMove = (event) => {
    const el = ref.current;
    if (!el) return;
    if (!boxRef.current) boxRef.current = el.getBoundingClientRect();
    const box = boxRef.current;
    el.style.setProperty('--spot-x', `${Math.round(event.clientX - box.left)}px`);
    el.style.setProperty('--spot-y', `${Math.round(event.clientY - box.top)}px`);
  };

  const handleLeave = () => {
    boxRef.current = null;
  };

  return (
    <Tag
      ref={ref}
      className={`rb-spotlight-card ${className}`.trim()}
      style={spotColor ? { '--spot-color': spotColor, ...rest.style } : rest.style}
      onPointerEnter={handleEnter}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      {...rest}
    >
      {children}
    </Tag>
  );
}
