import logo from '../assets/logo.png';
import { HapticButton, HapticLink } from './Haptic';

export default function Footer({ onInstall }: { onInstall?: () => void }) {
  return (
    <footer className="bg-[#1c1610] text-white mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="h-9 sm:h-10 w-auto flex-shrink-0" />
            <span className="font-semibold text-white/90 tracking-tight">My Sichos Tracker</span>
          </div>

          <div
            className="font-hebrew text-xl text-[#d4a843] tracking-wide"
            dir="rtl"
            lang="he"
          >
            אנא נפשי כתבית יהבית
          </div>

          <div className="text-xs text-white/40 text-center sm:text-right">
            <HapticLink href="/how-it-works" outer="inline-block mb-1" className="text-white/80 hover:text-white underline">How it works</HapticLink>
            {onInstall && (
              <HapticButton onClick={onInstall} outer="ml-4 mb-1" className="text-white/80 hover:text-white underline">Use as app</HapticButton>
            )}
            <p>Likkutei Sichos — 39 volumes</p>
            <p className="mt-0.5">© {new Date().getFullYear()} My Sichos Tracker</p>
          </div>
        </div>
        <p className="mt-8 pt-5 border-t border-white/10 text-center text-xs text-white/60">
          Created by <span className="font-medium text-white/90">browns.dev</span>
        </p>
      </div>
    </footer>
  );
}
