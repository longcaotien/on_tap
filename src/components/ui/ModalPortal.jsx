import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Renders overlays directly into document.body so ancestor transforms or
 * overflow rules can never misplace position:fixed modals or block clicks.
 */
export function ModalPortal({ children, onClose, lockScroll = true }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && onClose) {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = lockScroll ? document.body.style.overflow : '';
    if (lockScroll) document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (lockScroll) document.body.style.overflow = prevOverflow;
    };
  }, [onClose, lockScroll]);

  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}
