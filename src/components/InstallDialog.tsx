import { useEffect, useRef, type ReactNode } from 'react';
import { MoreVertical, Share, PlusSquare, X } from 'lucide-react';
import type { InstallWay } from '../lib/install';
import { HapticButton } from './Haptic';

interface Props {
  way: Exclude<InstallWay, 'prompt' | null>;
  isGuest: boolean;
  onSignUp: () => void;
  onClose: () => void;
}

const inline = 'inline -mt-1 mx-0.5';

const STEPS: Record<Props['way'], ReactNode[]> = {
  iphone: [
    <>Tap the Share button <Share size={18} className={inline} />. If you don't see it, tap the <strong>•••</strong> button first.</>,
    <>Scroll down and tap <strong>Add to Home Screen</strong> <PlusSquare size={18} className={inline} />.</>,
    <>Tap <strong>Add</strong>. If you see "Open as Web App", leave it on.</>,
  ],
  android: [
    <>Open the browser menu <MoreVertical size={18} className={inline} />.</>,
    <>Tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.</>,
    <>Confirm with <strong>Install</strong> or <strong>Add</strong>.</>,
  ],
  mac: [
    <>In the menu bar, click <strong>File</strong>.</>,
    <>Click <strong>Add to Dock</strong>.</>,
    <>Click <strong>Add</strong>.</>,
  ],
};

export default function InstallDialog({ way, isGuest, onSignUp, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      aria-labelledby="install-title"
      className="w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 text-[#1c1610] shadow-xl backdrop:bg-black/50"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="install-title" className="text-lg font-semibold">
            {way === 'mac' ? 'Add My Sichos Tracker to your Dock' : 'Add My Sichos Tracker to your home screen'}
          </h2>
          <HapticButton onClick={onClose} aria-label="Close" outer="-m-2" className="p-2 text-[#4a3f30] hover:text-[#1c1610]">
            <X size={20} />
          </HapticButton>
        </div>
        <ol className="mt-5 space-y-4">
          {STEPS[way].map((step, i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden="true" className="flex-shrink-0 w-7 h-7 rounded-full bg-[#0B1F3A] text-white text-sm font-semibold flex items-center justify-center">{i + 1}</span>
              <p className="pt-0.5">{step}</p>
            </li>
          ))}
        </ol>
        {way !== 'android' && (
          <div className="mt-6 rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm">
            {isGuest ? (
              <>
                <p>The app starts empty. To bring along the sichos you've checked off, create a free account first, then log in once in the app.</p>
                <HapticButton onClick={onSignUp} outer="mt-2" className="font-medium text-[#0B1F3A] underline">Create free account</HapticButton>
              </>
            ) : (
              <p>You'll need to log in once in the app. Your progress will be there.</p>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
