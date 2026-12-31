import { forwardRef, useImperativeHandle, useRef, useState, type AnchorHTMLAttributes, type ButtonHTMLAttributes } from 'react';
import HapticTap, { needsSwitch, vibrate } from './HapticTap';

/** Classes that place the control among its neighbors; className styles the control itself */
interface Outer { outer?: string }

const join = (...classes: (string | undefined)[]) => classes.filter(Boolean).join(' ');

/** A button that ticks when tapped. Use it for every button on the site. */
export const HapticButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & Outer>(
  function HapticButton({ outer, className, onClick, ...props }, ref) {
    const inner = useRef<HTMLButtonElement>(null);
    useImperativeHandle(ref, () => inner.current!);
    const [wrapped] = useState(needsSwitch);

    const button = (
      <button
        {...props}
        ref={inner}
        onClick={(e) => { vibrate(10); onClick?.(e); }}
        className={join(wrapped ? 'flex-auto' : outer, className)}
      />
    );
    if (!wrapped) return button;
    return (
      <span className={join(outer?.includes('absolute') ? '' : 'relative', outer?.includes('hidden') ? '' : 'inline-flex', outer)}>
        {button}
        {!props.disabled && <HapticTap onTap={() => inner.current?.click()} />}
      </span>
    );
  }
);

/** A link that ticks when tapped */
export function HapticLink({ outer, className, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & Outer) {
  const inner = useRef<HTMLAnchorElement>(null);
  const [wrapped] = useState(needsSwitch);

  const link = (
    <a
      {...props}
      ref={inner}
      onClick={(e) => { vibrate(10); onClick?.(e); }}
      className={join(wrapped ? '' : outer, className)}
    />
  );
  if (!wrapped) return link;
  return (
    <span className={join('relative inline-flex', outer)}>
      {link}
      <HapticTap onTap={() => inner.current?.click()} />
    </span>
  );
}
