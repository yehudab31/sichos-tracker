import { useState } from 'react';
import { Smartphone, X } from 'lucide-react';

/**
 * Phones only: the header has no room there. Computers get a header button.
 * Hiding it lasts until the page is reloaded.
 */
export default function InstallStrip({ onInstall }: { onInstall: () => void }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className="sm:hidden flex items-center bg-[#0B1F3A] text-white">
      <button onClick={onInstall} className="flex-1 flex items-center gap-2.5 pl-4 py-2.5 text-sm text-left">
        <Smartphone size={18} className="flex-shrink-0" />
        <span className="flex-1">Add to your home screen</span>
        <span className="flex-shrink-0 rounded-lg bg-white px-3 py-1.5 font-medium text-[#0B1F3A]">Use as app</span>
      </button>
      <button onClick={() => setDismissed(true)} aria-label="Hide" className="flex-shrink-0 p-3 text-white/70 hover:text-white">
        <X size={18} />
      </button>
    </div>
  );
}
