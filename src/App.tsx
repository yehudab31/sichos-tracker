import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import Header, { type AppView } from './components/Header';
import TopStats from './components/TopStats';
import Bookshelf from './components/Bookshelf';
import Footer from './components/Footer';
import WelcomeScreen from './components/WelcomeScreen';
import GuestBanner from './components/GuestBanner';
import type { AuthMode } from './components/AuthForm';
import ImportPrompt from './components/ImportPrompt';
import AdminStats from './components/AdminStats';
import StarsPanel from './components/StarsPanel';
import { useLearnedState, hasLocalProgress, clearLocalProgress, importLocalProgressToSupabase } from './hooks/useLearnedState';
import { useAuth } from './hooks/useAuth';
import { useSichaStars, hasLocalStars, clearLocalStars, importLocalStarsToSupabase } from './hooks/useSichaStars';
import { SAMPLE_VOLUMES } from './data/sampleData';
import InstallStrip from './components/InstallStrip';
import InstallDialog from './components/InstallDialog';
import { openInstallPrompt, useInstallWay } from './lib/install';
import { googleReturn } from './lib/googleLogin';
import { hadAccountAtOldAddress, newAddress, showMovedNotice } from './lib/moved';
import SichaPage from './components/SichaPage';
import { goToShelf, useSichaRoute } from './hooks/useSichaRoute';
import { useOnline } from './hooks/useOnline';
import { useAppUpdate } from './hooks/useAppUpdate';
import { Loader2, WifiOff } from 'lucide-react';
import { HapticButton, HapticLink } from './components/Haptic';

// Links from the old "share my progress" button now open the regular home page
if (new URLSearchParams(window.location.search).has('share')) {
  window.history.replaceState(null, '', window.location.pathname);
}

/**
 * The bookshelf stays in place, hidden, while a sicha's page is open. Coming back
 * puts both the page and an open book's list where they were.
 */
function useShelfPosition(away: boolean) {
  const spots = useRef(new Map<HTMLElement, number>());

  // Noted while scrolling, because a hidden list has already lost its place
  useEffect(() => {
    if (away) return;
    const kept = spots.current;
    const noteAll = () => {
      kept.clear();
      document.querySelectorAll<HTMLElement>('.sicha-list').forEach((list) => kept.set(list, list.scrollTop));
    };
    noteAll();
    const note = ({ target }: Event) => {
      if (target instanceof HTMLElement && target.matches('.sicha-list') && target.clientHeight) kept.set(target, target.scrollTop);
    };
    document.addEventListener('scroll', note, { capture: true, passive: true });
    // The scroll event comes a moment late, so a tap right after scrolling could miss it
    document.addEventListener('click', noteAll, { capture: true });
    return () => {
      document.removeEventListener('scroll', note, { capture: true });
      document.removeEventListener('click', noteAll, { capture: true });
    };
  }, [away]);

  useLayoutEffect(() => {
    if (!away) spots.current.forEach((top, list) => { list.scrollTop = top; });
  }, [away]);
}

function App() {
  const { user, loading: authLoading } = useAuth();
  const [learned, toggle, progressLoading] = useLearnedState(user);
  const { favorites, bookmarks, toggleFavorite, toggleBookmark } = useSichaStars(user);
  const [showImport, setShowImport]   = useState(false);
  const [importing, setImporting]     = useState(false);
  const [importChecked, setImportChecked] = useState(false);
  const [importError, setImportError] = useState('');
  const [view, setView] = useState<AppView>('shelf');
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);

  const openedSicha = useSichaRoute();
  useShelfPosition(openedSicha !== null);

  const [signingIn, setSigningIn] = useState(googleReturn !== null);
  const [googleError, setGoogleError] = useState('');

  useEffect(() => {
    void googleReturn?.then((error) => {
      if (error) {
        setGoogleError(error);
        setAuthMode('login');
      }
      setSigningIn(false);
    });
  }, []);

  const [showInstall, setShowInstall] = useState(false);
  const installWay = useInstallWay();
  const online = useOnline();
  const updateReady = useAppUpdate();

  useEffect(() => {
    if (user && !importChecked) {
      setAuthMode(null);
      if (hasLocalProgress() || hasLocalStars()) setShowImport(true);
      setImportChecked(true);
    }
    if (!user) { setImportChecked(false); setShowImport(false); }
  }, [user, importChecked]);

  async function handleImport() {
    if (!user) return;
    setImporting(true);
    setImportError('');
    try {
      await importLocalProgressToSupabase(user);
      await importLocalStarsToSupabase(user);
    } catch {
      setImportError('Import failed. Nothing was removed from this browser. Please try again.');
      setImporting(false);
      return;
    }
    // Saved to the account, so don't offer the same import again
    clearLocalProgress();
    clearLocalStars();
    window.location.reload();
  }

  function changeView(next: AppView) {
    goToShelf();
    setAuthMode(null);
    setView(next);
  }

  function openAuth(mode: AuthMode) {
    setGoogleError('');
    setAuthMode(mode);
    window.scrollTo(0, 0);
  }

  function handleInstall() {
    if (installWay === 'prompt') void openInstallPrompt();
    else setShowInstall(true);
  }
  const onInstall = installWay ? handleInstall : undefined;

  if (authLoading || signingIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf8f4]">
        <Loader2 size={28} className="animate-spin text-[#0B1F3A]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#faf8f4]">
      <Header user={user} view={view} onViewChange={changeView} onLogin={() => openAuth('login')} onInstall={onInstall} />
      {onInstall && <InstallStrip onInstall={onInstall} />}
      {showMovedNotice && (
        <div role="status" className="flex items-center justify-center gap-3 bg-[#0B1F3A] px-4 py-2 text-sm text-white">
          <span>We've moved to sichos.browns.dev. Open it, then add it to your home screen again.</span>
          <HapticLink href={newAddress()} target="_blank" rel="noopener" outer="flex-shrink-0" className="rounded-lg bg-white px-3 py-1.5 font-medium text-[#0B1F3A]">Open</HapticLink>
        </div>
      )}
      {updateReady && (
        <div role="status" className="flex items-center justify-center gap-3 bg-[#0B1F3A] px-4 py-2 text-sm text-white">
          A new version is ready
          <HapticButton onClick={() => window.location.reload()} className="rounded-lg bg-white px-3 py-1.5 font-medium text-[#0B1F3A]">Update</HapticButton>
        </div>
      )}
      {!online && (
        <p role="status" className="flex items-center justify-center gap-2 bg-[#ddd4c0] px-4 py-2 text-sm text-[#1c1610]">
          <WifiOff size={16} className="flex-shrink-0" />
          {user ? "You're offline. Changes are saved here and will sync when you're back online." : "You're offline. You can still check off sichos."}
        </p>
      )}
      <main className="flex-1">
        {user || !authMode ? (
          <>
            {!user && <GuestBanner moved={hadAccountAtOldAddress} onSignUp={() => openAuth('signup')} onLogin={() => openAuth('login')} />}
            <div hidden={openedSicha !== null}>
            {!user && view === 'shelf' && (
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
                <h1 className="font-serif text-3xl font-semibold text-[#1c1610]">Your Likkutei Sichos journey</h1>
                <p className="text-[#4a3f30] mt-2">Everything you need to learn Likkutei Sichos you'll find here: the original PDFs, audio shiurim, English translations and AI summaries.</p>
                <p className="text-[#4a3f30] mt-6">Track what you learn on your own bookshelf and see your progress across all 39 volumes, bookmark when you stop in the middle, and favorite the most special ones! <HapticLink href="/how-it-works" className="font-medium text-[#0B1F3A] underline">How it works</HapticLink></p>
              </div>
            )}
            {showImport && user && (
              <ImportPrompt onImport={handleImport} onDismiss={() => setShowImport(false)} loading={importing} error={importError} />
            )}
            {user && <AdminStats userEmail={user.email ?? undefined} />}

            {progressLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 size={24} className="animate-spin text-[#0B1F3A]" />
              </div>
            ) : (
              <>
                {/* Always show stats bar */}
                {view === 'shelf' && <TopStats volumes={SAMPLE_VOLUMES} learned={learned} />}

                {/* Main content area switches by view */}
                {view === 'shelf' && (
                  <Bookshelf
                    volumes={SAMPLE_VOLUMES}
                    learned={learned}
                    favorites={favorites}
                    bookmarks={bookmarks}
                    onToggle={toggle}
                    onToggleFavorite={toggleFavorite}
                    onToggleBookmark={toggleBookmark}
                  />
                )}
                {(view === 'favorites' || view === 'bookmarks') && (
                  <StarsPanel
                    mode={view}
                    volumes={SAMPLE_VOLUMES}
                    learned={learned}
                    favorites={favorites}
                    bookmarks={bookmarks}
                    toggleFavorite={toggleFavorite}
                    toggleBookmark={toggleBookmark}
                    onToggleLearned={toggle}
                  />
                )}
              </>
            )}
            </div>
            {openedSicha && (
              <SichaPage
                key={openedSicha.sicha.id} entry={openedSicha} ready={!progressLoading}
                isLearned={!!learned[openedSicha.sicha.id]} isFav={!!favorites[openedSicha.sicha.id]} isBook={!!bookmarks[openedSicha.sicha.id]}
                onToggle={toggle} onToggleFavorite={toggleFavorite} onToggleBookmark={toggleBookmark}
              />
            )}
          </>
        ) : (
          <WelcomeScreen initialMode={authMode} onBack={() => setAuthMode(null)} backLabel={openedSicha ? 'Back to the sicha' : 'Back to bookshelf'} error={googleError} />
        )}
      </main>
      <Footer onInstall={onInstall} />
      {showInstall && installWay && installWay !== 'prompt' && (
        <InstallDialog
          way={installWay}
          isGuest={!user}
          onSignUp={() => { setShowInstall(false); openAuth('signup'); }}
          onClose={() => setShowInstall(false)}
        />
      )}
    </div>
  );
}

export default App;
