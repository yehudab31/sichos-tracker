import { useState, useMemo, useRef, useLayoutEffect } from 'react';
import { X, Search } from 'lucide-react';
import SichaRow from './SichaRow';
import Bookcase from './Bookcase';
import { useShelfView } from '../hooks/useShelfView';
import { BOOKS, HEB_NUMS, pageProgress, type Book } from '../lib/books';
import type { Volume, Sicha } from '../data/sampleData';
import type { LearnedMap } from '../hooks/useLearnedState';
import type { StarsMap } from '../hooks/useSichaStars';
import { HapticButton } from './Haptic';

interface Props {
  volumes: Volume[];
  learned: LearnedMap;
  favorites: StarsMap;
  bookmarks: StarsMap;
  onToggle: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}

// ── English → Hebrew search ───────────────────────────────────────────────────

const EN_TO_HE: Record<string, string> = {
  'bereishis':'בראשית','bereishit':'בראשית','genesis':'בראשית','bereshit':'בראשית',
  'noach':'נח','noah':'נח',
  'lech lecha':'לך לך','lech':'לך לך','lecha':'לך לך',
  'vayeira':'וירא','vayera':'וירא',
  'chayei sarah':'חיי שרה','chaye sara':'חיי שרה',
  'toldos':'תולדות','toldot':'תולדות',
  'vayeitzei':'ויצא','vayetzei':'ויצא',
  'vayishlach':'וישלח',
  'vayeishev':'וישב','vayeshev':'וישב',
  'mikeitz':'מקץ','miketz':'מקץ',
  'vayigash':'ויגש',
  'vayechi':'ויחי','vaychi':'ויחי',
  'shemos':'שמות','shemot':'שמות','exodus':'שמות',
  'vaeira':'וארא',"va'eira":'וארא',
  'bo':'בא',
  'beshalach':'בשלח',
  'yisro':'יתרו','yitro':'יתרו','jethro':'יתרו',
  'mishpatim':'משפטים',
  'terumah':'תרומה','trumah':'תרומה',
  'tetzaveh':'תצוה','titzaveh':'תצוה',
  'ki sisa':'תשא','ki tisa':'תשא','tisa':'תשא',
  'vayakhel':'ויקהל',
  'pekudei':'פקודי','pikudei':'פקודי',
  'vayikra':'ויקרא','leviticus':'ויקרא',
  'tzav':'צו','zav':'צו',
  'shemini':'שמיני','shmini':'שמיני',
  'tazria':'תזריע',
  'metzora':'מצורע','metzorah':'מצורע',
  'acharei':'אחרי','achrei':'אחרי',
  'kedoshim':'קדושים',
  'emor':'אמור',
  'behar':'בהר',
  'bechukosai':'בחוקותי','bechukotai':'בחוקותי',
  'bamidbar':'במדבר','numbers':'במדבר',
  'naso':'נשא','nasso':'נשא',
  'behaaloscha':'בהעלותך',"beha'aloscha":'בהעלותך',
  'shlach':'שלח','shelach':'שלח',
  'korach':'קרח',
  'chukas':'חוקת','chukat':'חוקת',
  'balak':'בלק',
  'pinchas':'פנחס','pinchus':'פנחס',
  'mattos':'מטות','matot':'מטות','matos':'מטות',
  'masei':'מסעי','massei':'מסעי',
  'devarim':'דברים','deuteronomy':'דברים',
  'vaeschanan':'ואתחנן','vaetchanan':'ואתחנן',
  'eikev':'עקב','ekev':'עקב',
  'reeh':'ראה',"re'eh":'ראה',
  'shoftim':'שופטים',
  'ki seitzei':'תצא','ki tetzei':'תצא','tetzei':'תצא',
  'ki savo':'תבא','ki tavo':'תבא','tavo':'תבא',
  'nitzavim':'נצבים','netzavim':'נצבים',
  'vayelech':'וילך',
  'haazinu':'האזינו',
  'vezos haberacha':'ברכה','vzos habracha':'ברכה','vezot haberacha':'ברכה',
  'pirkei avos':'פר"א','pirkei avot':'פר"א','avos':'פר"א',
  'chanukah':'חנוכה','hanukkah':'חנוכה',
  'purim':'פורים',
  'pesach':'חה"פ','passover':'חה"פ',
  'shavuos':'חה"ש','shavuot':'חה"ש',
  'sukkos':'חה"ס','sukkot':'חה"ס',
};

function getHebrewQuery(q: string): string | null {
  const lower = q.toLowerCase().trim();
  if (EN_TO_HE[lower]) return EN_TO_HE[lower];
  for (const [eng, heb] of Object.entries(EN_TO_HE)) {
    if (eng.startsWith(lower) && lower.length >= 3) return heb;
  }
  return null;
}

function matchesSicha(sicha: Sicha, q: string): boolean {
  if (!q.trim()) return false;
  const lower = q.toLowerCase();
  if (sicha.title.includes(q) || sicha.title.toLowerCase().includes(lower)) return true;
  const heb = getHebrewQuery(q);
  return !!(heb && sicha.title.includes(heb));
}

// ── Storage keys ───────────────────────────────────────────────────────

const SESSION_KEY = 'sichosTracker_openVolumeId';
const SCROLL_KEY  = 'sichosTracker_drawerScroll';

// ── SichaDrawer ───────────────────────────────────────────────────────────────

function SichaDrawer({ book, learned, favorites, bookmarks, onToggle, onToggleFavorite, onToggleBookmark, onClose }: {
  book: Book; learned: LearnedMap; favorites: StarsMap; bookmarks: StarsMap;
  onToggle: (id: string) => void; onToggleFavorite: (id: string) => void;
  onToggleBookmark: (id: string) => void; onClose: () => void;
}) {
  const { total, done, percent } = pageProgress(book, learned);
  const listRef    = useRef<HTMLDivElement>(null);

  // Phones may reload a background tab, so put the list back where it was
  useLayoutEffect(() => {
    try {
      const saved = sessionStorage.getItem(SCROLL_KEY);
      if (saved && listRef.current) listRef.current.scrollTop = Number(saved);
    } catch { /* storage unavailable */ }
  }, []);

  function saveScroll(e: React.UIEvent<HTMLDivElement>) {
    try { sessionStorage.setItem(SCROLL_KEY, String(e.currentTarget.scrollTop)); } catch { /* storage unavailable */ }
  }

  return (
    <>
      <div className="fixed inset-x-0 top-0 -bottom-32 bg-black/40 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="below-toolbar fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-white shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#ddd4c0]">
          <div dir="rtl">
            <h2 className="text-lg font-semibold text-[#1c1610] font-hebrew">{book.name}</h2>
            {book.isParsha && book.details.length > 0 && <p className="text-sm text-[#4a3f30] font-hebrew">{book.details.join(' · ')}</p>}
            <p dir="ltr" className="text-xs text-[#4a3f30] mt-0.5 text-right">{done} / {total} pages · {percent}% complete</p>
          </div>
          <HapticButton onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-[#4a3f30] hover:bg-[#f7f3ed] transition-colors">
            <X size={16} />
          </HapticButton>
        </div>
        <div className="px-6 py-3 border-b border-[#ddd4c0] bg-[#f7f3ed]">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-[#ddd4c0] overflow-hidden">
              <div className="h-2 rounded-full bg-[#0B1F3A] transition-all duration-500" style={{ width: `${percent}%` }} />
            </div>
            <span className="text-xs font-semibold text-[#0B1F3A]">{percent}%</span>
          </div>
        </div>
        <div ref={listRef} onScroll={saveScroll} className="sicha-list flex-1 overflow-y-auto">
          {book.entries.map(({ sicha: s, volId }) => (
            <SichaRow
              key={s.id} sicha={s} volId={volId}
              isLearned={!!learned[s.id]} isFav={!!favorites[s.id]} isBook={!!bookmarks[s.id]}
              onToggle={onToggle} onToggleFavorite={onToggleFavorite} onToggleBookmark={onToggleBookmark}
            />
          ))}
        </div>
        <div className="px-6 py-4 border-t border-[#ddd4c0] bg-[#f7f3ed]">
          <p className="text-xs text-[#4a3f30]/70 text-center">
            Dach: summary on dach.dev · PDF: the original · English: full translation
          </p>
        </div>
      </div>
    </>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function Bookshelf({ volumes, learned, favorites, bookmarks, onToggle, onToggleFavorite, onToggleBookmark }: Props) {
  const [search, setSearch] = useState('');
  const [view, changeView] = useShelfView();
  const books = BOOKS[view];

  const [openKey, setOpenKey] = useState<string | null>(() => {
    try { return sessionStorage.getItem(SESSION_KEY); } catch { return null; }
  });

  const openBook = books.find((b) => b.key === openKey) ?? null;

  function handleOpen(book: Book | null) {
    setOpenKey(book?.key ?? null);
    try {
      sessionStorage.removeItem(SCROLL_KEY);
      if (book) sessionStorage.setItem(SESSION_KEY, book.key);
      else sessionStorage.removeItem(SESSION_KEY);
    } catch { /* storage unavailable */ }
  }

  const searchResults = useMemo(() => {
    const q = search.trim();
    if (!q) return null;
    const hits: { sicha: Sicha; vol: Volume }[] = [];
    for (const vol of volumes) {
      for (const s of vol.sichos) {
        if (matchesSicha(s, q)) hits.push({ sicha: s, vol });
      }
    }
    return hits;
  }, [search, volumes]);

  const matchingIds = useMemo(
    () => searchResults && new Set(searchResults.map(r => r.sicha.id)),
    [searchResults]
  );

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-14">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-[#1c1610] tracking-tight">My Bookshelf</h2>
        <p className="text-sm text-[#4a3f30] mt-0.5">Track your Likkutei Sichos learning</p>
      </div>

      <div className="relative mb-4">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4a3f30]/40 pointer-events-none" />
        <input
          type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search: בראשית, Bereishis, Noach, Chanukah…"
          className="w-full pl-9 pr-9 py-2.5 text-sm rounded-xl border border-[#ddd4c0] bg-white text-[#1c1610] placeholder:text-[#4a3f30]/40 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A] transition-all"
        />
        {search && (
          <HapticButton onClick={() => setSearch('')} outer="absolute right-3 top-1/2 -translate-y-1/2" className="text-[#4a3f30]/40 hover:text-[#4a3f30]">
            <X size={14} />
          </HapticButton>
        )}
      </div>

      {searchResults !== null && (
        <div className="bg-white rounded-2xl border border-[#ddd4c0] shadow-sm overflow-hidden mb-4">
          <div className="bg-[#f7f3ed] px-6 py-3 border-b border-[#ddd4c0]">
            <span className="text-xs text-[#4a3f30] font-medium">
              {searchResults.length === 0 ? 'No results' : `${searchResults.length} sicha${searchResults.length !== 1 ? 's' : ''} found`}
            </span>
          </div>
          {searchResults.length > 0 && (
            <div className="sicha-list max-h-96 overflow-y-auto">
              {searchResults.map(({ sicha, vol }) => (
                <SichaRow
                  key={sicha.id} sicha={sicha} volId={vol.id}
                  volLabel={`חלק ${HEB_NUMS[vol.id] ?? vol.id}`}
                  isLearned={!!learned[sicha.id]} isFav={!!favorites[sicha.id]} isBook={!!bookmarks[sicha.id]}
                  onToggle={onToggle} onToggleFavorite={onToggleFavorite} onToggleBookmark={onToggleBookmark}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <Bookcase
        view={view} onViewChange={changeView} learned={learned} matchingIds={matchingIds} onOpen={handleOpen}
        hint={view === 'chalakim' ? 'Click a volume to track which sichos you have learned' : 'Click a parsha to see all its sichos, including its Yomim Tovim'}
      />

      {openBook && (
        <SichaDrawer
          key={openBook.key} book={openBook} learned={learned} favorites={favorites} bookmarks={bookmarks}
          onToggle={onToggle} onToggleFavorite={onToggleFavorite} onToggleBookmark={onToggleBookmark}
          onClose={() => handleOpen(null)}
        />
      )}
    </section>
  );
}
