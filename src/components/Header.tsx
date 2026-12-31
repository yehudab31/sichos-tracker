import { LogOut, Share2, Check, Star, Bookmark, MonitorDown } from 'lucide-react';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { User } from '@supabase/supabase-js';
import logo from '../assets/logo.png';
import { HapticButton } from './Haptic';

const SITE_URL = 'https://sichos-tracker.vercel.app/';

export type AppView = 'shelf' | 'favorites' | 'bookmarks';

interface Props {
  user: User | null;
  view: AppView;
  onViewChange: (v: AppView) => void;
  onLogin: () => void;
  /** Missing when the site can't be installed or already runs as an app */
  onInstall?: () => void;
}

export default function Header({ user, view, onViewChange, onLogin, onInstall }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  // Phones open their own share window; computers copy the link
  async function handleShare() {
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      navigator.share({ title: 'My Sichos Tracker', url: SITE_URL }).catch(() => { /* closed without sharing */ });
      return;
    }
    try {
      await navigator.clipboard.writeText(SITE_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copy the link:', SITE_URL);
    }
  }

  return (
    <header className="bg-white border-b border-[#ddd4c0] sticky top-0 z-50 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo — clicking returns to shelf */}
          <HapticButton
            onClick={() => onViewChange('shelf')}
            className="flex items-center gap-2 sm:gap-3 hover:opacity-80 transition-opacity"
          >
            <img src={logo} alt="" className="h-9 sm:h-10 w-auto flex-shrink-0" />
            <div className="text-left">
              <span className="text-[#1c1610] font-semibold text-base sm:text-lg leading-tight tracking-tight block">My Sichos Tracker</span>
              <span className="hidden sm:block text-[10px] text-[#4a3f30] tracking-widest uppercase leading-tight">Likkutei Sichos</span>
            </div>
          </HapticButton>

            <nav className="flex items-center gap-2">
              {user && <span className="hidden lg:block text-xs text-[#4a3f30] truncate max-w-[160px] mr-1">{user.email}</span>}

              {onInstall && (
                <HapticButton
                  onClick={onInstall}
                  outer="hidden sm:flex" className="flex items-center gap-1.5 text-xs font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border text-[#4a3f30] border-[#ddd4c0] hover:border-[#0B1F3A] hover:text-[#0B1F3A] transition-all duration-150"
                >
                  <MonitorDown size={13} />
                  Use as app
                </HapticButton>
              )}

              {/* Favorites tab */}
              <HapticButton
                onClick={() => onViewChange(view === 'favorites' ? 'shelf' : 'favorites')}
                className={`flex items-center gap-1.5 text-xs font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border transition-all duration-150 ${
                  view === 'favorites'
                    ? 'bg-amber-50 border-amber-300 text-amber-700'
                    : 'text-[#4a3f30] border-[#ddd4c0] hover:border-amber-300 hover:text-amber-600'
                }`}
              >
                <Star size={12} fill={view === 'favorites' ? '#d97706' : 'none'} />
                <span className="hidden sm:inline">Favorites</span>
              </HapticButton>

              {/* Bookmarks tab */}
              <HapticButton
                onClick={() => onViewChange(view === 'bookmarks' ? 'shelf' : 'bookmarks')}
                className={`flex items-center gap-1.5 text-xs font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border transition-all duration-150 ${
                  view === 'bookmarks'
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'text-[#4a3f30] border-[#ddd4c0] hover:border-blue-300 hover:text-blue-600'
                }`}
              >
                <Bookmark size={12} fill={view === 'bookmarks' ? '#3b82f6' : 'none'} />
                <span className="hidden sm:inline">Bookmarks</span>
              </HapticButton>

              {user ? (<>
              {/* Share */}
              <HapticButton
                onClick={handleShare}
                className={`flex items-center gap-1.5 text-xs font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border transition-all duration-200 ${
                  copied
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'text-[#4a3f30] border-[#ddd4c0] hover:border-[#0B1F3A] hover:text-[#0B1F3A]'
                }`}
                title="Share My Sichos Tracker"
                aria-label="Share My Sichos Tracker"
              >
                {copied ? <Check size={13} /> : <Share2 size={13} />}
                <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
              </HapticButton>

              {/* Log out */}
              <HapticButton
                onClick={handleLogout}
                outer="ml-1" className="flex items-center gap-1.5 text-sm font-medium text-[#4a3f30] hover:text-red-600 transition-colors"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Log Out</span>
              </HapticButton>
              </>) : (
                <HapticButton
                  onClick={onLogin}
                  outer="ml-1" className="text-sm font-medium text-white bg-[#0B1F3A] px-3 py-1.5 rounded-lg hover:bg-[#162d4f] transition-colors whitespace-nowrap"
                >
                  Log In
                </HapticButton>
              )}
            </nav>
        </div>
      </div>
    </header>
  );
}
