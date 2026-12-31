import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import logo from '../assets/logo.png';
import { fetchRows } from '../lib/accountStore';
import { createVisitorClient } from '../lib/supabase';
import { SAMPLE_VOLUMES } from '../data/sampleData';
import type { LearnedMap } from '../hooks/useLearnedState';
import { useShelfView } from '../hooks/useShelfView';
import Bookcase from './Bookcase';
import { HapticLink } from './Haptic';
import TopStats from './TopStats';

interface Props {
  userId: string;
}

export default function ShareView({ userId }: Props) {
  const [learned, setLearned] = useState<LearnedMap>({});
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [view, changeView]    = useShelfView();

  useEffect(() => {
    fetchRows(userId, 'learned', createVisitorClient()).catch(() => null).then((rows) => {
      if (rows) setLearned(Object.fromEntries(rows.map((row) => [row.sicha_id, true])));
      else setError('Could not load progress.');
      setLoading(false);
    });
  }, [userId]);

  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      {/* Mini header */}
      <header className="bg-white border-b border-[#ddd4c0] sticky top-0 z-50 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="h-9 sm:h-10 w-auto flex-shrink-0" />
            <div>
              <span className="text-[#1c1610] font-semibold text-base sm:text-lg leading-tight tracking-tight">My Sichos Tracker</span>
              <span className="hidden sm:block text-[10px] text-[#4a3f30] tracking-widest uppercase ml-0.5">Shared Progress</span>
            </div>
          </div>
          <HapticLink href="/" className="text-sm font-medium text-[#0B1F3A] hover:underline">
            Start tracking →
          </HapticLink>
        </div>
      </header>

      <main className="flex-1 w-full">
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <Loader2 size={28} className="animate-spin text-[#0B1F3A]" />
          </div>
        ) : error ? (
          <div className="text-center py-32 text-[#4a3f30]">{error}</div>
        ) : (
          <>
            <h1 className="sr-only">Shared Likkutei Sichos progress</h1>
            <TopStats volumes={SAMPLE_VOLUMES} learned={learned} title="Shared Progress" />
            <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-14">
              <Bookcase view={view} onViewChange={changeView} learned={learned} hint="Each sefer fills up as its sichos are learned" />
              <div className="mt-8 text-center">
                <HapticLink href="/" className="rounded-lg bg-[#0B1F3A] px-6 py-3 text-sm font-medium text-white hover:bg-[#162d4f] transition-colors">
                  Start your own tracker
                </HapticLink>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
