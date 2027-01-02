import { useRef } from 'react';
import { useMagnet } from '../../motion/index.jsx';

/**
 * React Bits-inspired Magnetic CTA button wrapper.
 */
export function MagneticButton({ className = '', strength = 0.2, children, ...rest }) {
  const ref = useRef(null);
  useMagnet(ref, strength);
  return (
    <button ref={ref} className={className} {...rest}>
      {children}
    </button>
  );
}
