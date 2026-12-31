import { AlertCircle } from 'lucide-react';
import { HapticButton } from './Haptic';

interface Props {
  onSignUp: () => void;
  onLogin: () => void;
  /** They were logged in at the site's old address */
  moved: boolean;
}

export default function GuestBanner({ onSignUp, onLogin, moved }: Props) {
  return (
    <div className="bg-amber-50 border-b border-amber-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
        <p className="flex-1 flex items-start sm:items-center gap-2 text-sm text-[#1c1610]">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5 sm:mt-0 text-amber-700" />
          <span>{moved ? "We've moved to a new address. Your progress is safe: log in again to see it." : "You're not logged in. Your progress can be lost. Create a free account to keep it."}</span>
        </p>
        <HapticButton
          onClick={moved ? onLogin : onSignUp}
          outer="flex-shrink-0" className="text-sm font-medium text-white bg-[#0B1F3A] px-4 py-2 rounded-lg hover:bg-[#162d4f] transition-colors"
        >
          {moved ? 'Log in' : 'Create free account'}
        </HapticButton>
      </div>
    </div>
  );
}
