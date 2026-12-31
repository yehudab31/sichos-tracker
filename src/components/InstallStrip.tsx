import { useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { HapticButton } from './Haptic';

/**
 * Phones only: the header has no room there. Computers get a header button.
 * Hiding it lasts until the page is reloaded.
 */
export default function InstallStrip({ onInstall }: { onInstall: () => void }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className="sm:hidden flex items-center bg-[#0B1F3A] text-white">
      <HapticButton onClick={onInstall} outer="flex-1" className="flex items-center gap-2.5 pl-4 py-2.5 text-sm text-left">
        <Smartphone size={18} className="flex-shrink-0" />
        <span className="flex-1">Add to your home screen</span>
        <span className="flex-shrink-0 rounded-lg bg-white px-3 py-1.5 font-medium text-[#0B1F3A]">Use as app</span>
      </HapticButton>
      <HapticButton onClick={() => setDismissed(true)} aria-label="Hide" outer="flex-shrink-0" className="p-3 text-white/70 hover:text-white">
        <X size={18} />
      </HapticButton>
    </div>
  );
}
