import { useState } from 'react';

const canVibrate = () => typeof navigator.vibrate === 'function';

// Safari has no vibration API, but it ticks when a finger flips a native switch.
export const needsSwitch = () =>
  !canVibrate() && 'switch' in HTMLInputElement.prototype && window.matchMedia('(pointer: coarse)').matches;

/** Short buzz on phones that support vibration (Android). */
export function vibrate(ms: number) {
  if (canVibrate()) navigator.vibrate(ms);
}

/**
 * iPhone/iPad only: an invisible switch laid over a control. Since iOS 26.5 only a
 * real tap on the switch ticks, so it has to receive the tap itself and pass it on.
 * It is clipped to the control, as the native switch is wider than a small icon and
 * would otherwise widen the page. The parent must be positioned. Renders nothing on other devices.
 */
export default function HapticTap({ onTap }: { onTap: () => void }) {
  const [enabled] = useState(needsSwitch);
  if (!enabled) return null;

  return (
    <label aria-hidden="true" onClick={onTap} className="absolute inset-0 z-20 overflow-hidden cursor-pointer select-none">
      <input
        type="checkbox"
        {...{ switch: '' }}
        tabIndex={-1}
        // The label forwards its tap here; don't let that count as a second tap
        onClick={(e) => e.stopPropagation()}
        className="absolute opacity-0 pointer-events-none"
      />
    </label>
  );
}
