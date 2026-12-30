import { Fragment, useState, useMemo, useRef, useLayoutEffect } from 'react';
import { X, Search } from 'lucide-react';
import SichaRow, { DachIcon } from './SichaRow';
import HapticTap, { vibrate } from './HapticTap';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { BOOKS, HEB_NUMS, pageProgress, type Book, type ShelfView } from '../lib/books';
import type { Volume, Sicha } from '../data/sampleData';
import type { LearnedMap } from '../hooks/useLearnedState';
import type { StarsMap } from '../hooks/useSichaStars';

interface Props {
  volumes: Volume[];
  learned: LearnedMap;
  favorites: StarsMap;
  bookmarks: StarsMap;
  onToggle: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}

// ── Design tokens ─────────────────────────────────────────────────────────────

const BOOK_HEIGHT = 250;
const EMPTY_BG    = '#f3f3f4';
const FILL_BG     = '#0B1F3A';
const SPINE_TEXT  = '#0B1F3A';
const SPINE_SILVER = '#CDD2DA';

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

// ── Spine lettering ───────────────────────────────────────────────────────────

function SpineLine() {
  return <div className="spine-ridge" />;
}

/** Phone spines are narrow, so a long parsha name gets smaller letters there */
function spineSize(text: string): string {
  const longest = Math.max(...text.split(' ').map((word) => word.length));
  if (longest <= 4) return 'text-[12px]';
  if (longest === 5) return 'text-[min(10px,2.75vw)]';
  return longest === 6 ? 'text-[min(9px,2.35vw)]' : 'text-[min(8px,2.1vw)]';
}

function SpineContent({ book }: { book: Book }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-between" style={{ padding: '8px 1px' }}>
      <SpineLine />
      <div className="flex flex-1 items-center justify-center overflow-hidden" style={{ minHeight: 0 }}>
        <span dir="rtl" style={{ fontSize: 7, fontFamily: 'serif', textAlign: 'center', lineHeight: 1.45, letterSpacing: '0.07em', padding: '0 2px' }}>
          לקוטי שיחות
          {book.subtitle && <span className="block">{book.subtitle}</span>}
        </span>
      </div>
      <SpineLine />
      <div className="flex flex-[1.2] items-center justify-center overflow-hidden" style={{ minHeight: 0 }}>
        <span dir="rtl" className={`${spineSize(book.spine.join(' '))} lg:text-[13px]`} style={{ fontWeight: '700', fontFamily: 'serif', textAlign: 'center', lineHeight: 1.2 }}>
          {book.spine.map((name) => (
            <span key={name} className="block">
              {name.split(' ').map((word, i) => (
                <Fragment key={i}>{i > 0 && <> <br className="sm:hidden" /></>}{word}</Fragment>
              ))}
            </span>
          ))}
        </span>
      </div>
      <SpineLine />
      <div className="flex flex-[1.2] items-center justify-center overflow-hidden" style={{ minHeight: 0 }}>
        <span dir="rtl" className={`text-[min(7.5px,2vw)] ${book.subtitle ? 'lg:text-[10px]' : ''}`} style={{ fontFamily: 'serif', textAlign: 'center', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
          {book.details.join('\n')}
        </span>
      </div>
      <SpineLine />
      <div className="flex items-center justify-center w-full flex-shrink-0" style={{ padding: '5px 0' }}>
        <div className="kehot-logo" />
      </div>
      <SpineLine />
    </div>
  );
}

// ── BookSpine ─────────────────────────────────────────────────────────────────

function BookSpine({ book, fillPct, onClick, dimmed }: {
  book: Book; fillPct: number; onClick: () => void; dimmed?: boolean;
}) {
  function handleClick() {
    vibrate(12);
    onClick();
  }

  return (
    <div className="relative">
    <button
      onClick={handleClick}
      title={`${book.name} — ${fillPct}%`}
      className={`group relative block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A]/40 transition-opacity duration-200 ${dimmed ? 'opacity-20' : 'opacity-100'}`}
      style={{ width: '100%' }}
    >
      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#0B1F3A] text-white text-[10px] font-medium px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap z-20">
        {fillPct}%
      </div>

      <div
        className="book-spine relative overflow-hidden w-full transition-transform duration-200 group-hover:scale-[1.04] group-hover:-translate-y-1.5"
        style={{ height: BOOK_HEIGHT, backgroundColor: EMPTY_BG }}
      >
        {/* Fill rising from bottom */}
        <div className="absolute bottom-0 left-0 right-0 transition-all duration-700"
          style={{ height: `${fillPct}%`, background: FILL_BG }} />

        {/* Navy lettering, with a silver copy showing only where the fill covers it */}
        <div className="absolute inset-0" style={{ color: SPINE_TEXT }}>
          <SpineContent book={book} />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 transition-all duration-700"
          style={{ color: SPINE_SILVER, clipPath: `inset(${100 - fillPct}% 0 0 0)` }}
        >
          <SpineContent book={book} />
        </div>
      </div>
    </button>
    <HapticTap onTap={handleClick} />
    </div>
  );
}

// ── Storage keys ───────────────────────────────────────────────────────

const VIEW_KEY    = 'sichos-shelf-view';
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
      <div className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-white shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#ddd4c0]">
          <div dir="rtl">
            <h2 className="text-lg font-semibold text-[#1c1610] font-serif">{book.name}</h2>
            {book.subtitle && book.details.length > 0 && <p className="text-sm text-[#4a3f30] font-serif">{book.details.join(' · ')}</p>}
            <p dir="ltr" className="text-xs text-[#4a3f30] mt-0.5 text-right">{done} / {total} pages · {percent}% complete</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-[#4a3f30] hover:bg-[#f7f3ed] transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="px-6 py-3 border-b border-[#ddd4c0] bg-[#f7f3ed]">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-[#ddd4c0] overflow-hidden">
              <div className="h-2 rounded-full bg-[#0B1F3A] transition-all duration-500" style={{ width: `${percent}%` }} />
            </div>
            <span className="text-xs font-semibold text-[#0B1F3A]">{percent}%</span>
          </div>
        </div>
        <div ref={listRef} onScroll={saveScroll} className="flex-1 overflow-y-auto py-2">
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
            <span className="inline-block align-middle mr-1"><DachIcon size={12} /></span>
            Learn the sicha on dach.dev (opens in a new tab)
          </p>
        </div>
      </div>
    </>
  );
}

const SHELF_VIEWS: { id: ShelfView; hebrew: string; english: string }[] = [
  { id: 'chalakim', hebrew: 'חלקים', english: 'By volume (Chalakim)' },
  { id: 'parshiyos', hebrew: 'פרשיות', english: 'By parsha (Parshiyos)' },
];

// ── Main ──────────────────────────────────────────────────────────────────────

export default function Bookshelf({ volumes, learned, favorites, bookmarks, onToggle, onToggleFavorite, onToggleBookmark }: Props) {
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ShelfView>(() => {
    try { return localStorage.getItem(VIEW_KEY) === 'parshiyos' ? 'parshiyos' : 'chalakim'; } catch { return 'chalakim'; }
  });
  const books = BOOKS[view];

  function changeView(next: ShelfView) {
    vibrate(12);
    setView(next);
    try { localStorage.setItem(VIEW_KEY, next); } catch { /* storage unavailable */ }
  }

  // Each row of books sits on its own shelf (keep in step with the grid columns)
  const perShelf = useMediaQuery('(min-width: 640px)') ? 13 : 8;
  const shelves = useMemo(
    () => Array.from({ length: Math.ceil(books.length / perShelf) }, (_, i) =>
      books.slice(i * perShelf, (i + 1) * perShelf)),
    [books, perShelf]
  );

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
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4a3f30]/40 hover:text-[#4a3f30]">
            <X size={14} />
          </button>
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
            <div className="max-h-96 overflow-y-auto">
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

      <div className="bg-white rounded-2xl border border-[#ddd4c0] shadow-sm overflow-hidden">
        <div dir="rtl" className="bg-[#f7f3ed] px-4 sm:px-6 py-2.5 border-b border-[#ddd4c0] flex items-center justify-between gap-3">
          <span className="text-xs text-[#4a3f30] font-medium">
            לקוטי שיחות — {view === 'chalakim' ? `${volumes.length} חלקים` : `${books.length} ספרים`}
          </span>
          <div role="group" aria-label="Arrange the bookshelf by" className="flex flex-shrink-0 rounded-lg border border-[#ddd4c0] bg-white p-0.5">
            {SHELF_VIEWS.map(({ id, hebrew, english }) => (
              <div key={id} className="relative">
                <button
                  onClick={() => changeView(id)}
                  aria-pressed={view === id}
                  aria-label={english}
                  className={`rounded-md px-3.5 py-1.5 font-serif text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A]/40 ${
                    view === id ? 'bg-[#0B1F3A] text-white' : 'text-[#4a3f30] hover:text-[#0B1F3A]'
                  }`}
                >
                  {hebrew}
                </button>
                <HapticTap onTap={() => changeView(id)} />
              </div>
            ))}
          </div>
        </div>
        <div className="px-[15px] sm:px-10 pt-4 sm:pt-6 pb-3">
          <div className="bookcase">
            <div className="bookcase-ledge" />
            {shelves.map(shelf => (
              <div key={shelf[0].key}>
                <div dir="rtl" className="bookcase-row grid grid-cols-8 gap-1 sm:grid-cols-[repeat(13,minmax(0,1fr))] sm:gap-1.5 items-end">
                  {shelf.map(book => (
                    <BookSpine key={book.key} book={book} fillPct={pageProgress(book, learned).percent}
                      onClick={() => handleOpen(book)}
                      dimmed={matchingIds !== null && !book.entries.some(e => matchingIds.has(e.sicha.id))} />
                  ))}
                </div>
                <div className="bookcase-board" />
              </div>
            ))}
            <div className="bookcase-base" />
          </div>
        </div>
        <p className="text-xs text-[#4a3f30]/50 text-center py-4">{view === 'chalakim' ? 'Click a volume to track which sichos you have learned' : 'Click a parsha to see all its sichos, including its Yomim Tovim'}</p>
      </div>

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
