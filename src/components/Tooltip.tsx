import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  label: string;
  children: ReactNode;
}

const EDGE = 8;

// Rendered in a portal so scrolling panels can't cut it off.
export default function Tooltip({ label, children }: Props) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const tip = tipRef.current;
    if (!open || !anchor || !tip) return;
    const a = anchor.getBoundingClientRect();
    const center = a.left + a.width / 2;
    const maxLeft = document.documentElement.clientWidth - tip.offsetWidth - EDGE;
    const left = Math.max(EDGE, Math.min(center - tip.offsetWidth / 2, maxLeft));
    tip.style.left = `${left}px`;
    tip.style.top = `${a.top - tip.offsetHeight - 10}px`;
    tip.style.setProperty('--arrow-x', `${center - left}px`);
  }, [open, label]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('scroll', close, true);
    window.addEventListener('blur', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('blur', close);
    };
  }, [open]);

  return (
    <span
      ref={anchorRef}
      className="inline-flex flex-shrink-0"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(true); }}
      onPointerLeave={() => setOpen(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setOpen(true); }}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && createPortal(
        <div ref={tipRef} role="tooltip" dir="ltr" className="site-tooltip">{label}</div>,
        document.body
      )}
    </span>
  );
}
