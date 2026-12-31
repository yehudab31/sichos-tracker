import { Fragment, useMemo } from 'react';
import HapticTap, { vibrate } from './HapticTap';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { BOOKS, pageProgress, type Book, type ShelfView } from '../lib/books';
import type { LearnedMap } from '../hooks/useLearnedState';

// ── Design tokens ─────────────────────────────────────────────────────────────

const BOOK_HEIGHT = 250;
const EMPTY_BG    = '#f3f3f4';
const FILL_BG     = '#0B1F3A';
const SPINE_TEXT  = '#0B1F3A';
const SPINE_SILVER = '#CDD2DA';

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
    <div className="font-hebrew absolute inset-0 flex flex-col items-center justify-between" style={{ padding: '8px 1px' }}>
      <SpineLine />
      <div className="flex flex-1 items-center justify-center overflow-hidden" style={{ minHeight: 0 }}>
        <span dir="rtl" style={{ fontSize: 7, textAlign: 'center', lineHeight: 1.45, letterSpacing: '0.07em', padding: '0 2px' }}>
          לקוטי שיחות
        </span>
      </div>
      <SpineLine />
      <div className="flex flex-[1.2] items-center justify-center overflow-hidden" style={{ minHeight: 0 }}>
        <span dir="rtl" className={`${spineSize(book.spine.join(' '))} lg:text-[13px]`} style={{ fontWeight: '700', textAlign: 'center', lineHeight: 1.2 }}>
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
        <span dir="rtl" className={`text-[min(7.5px,2vw)] ${book.isParsha ? 'lg:text-[10px]' : ''}`} style={{ textAlign: 'center', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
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
  book: Book; fillPct: number; onClick?: () => void; dimmed?: boolean;
}) {
  const spine = (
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
  );

  if (!onClick) return <div title={`${book.name} — ${fillPct}%`}>{spine}</div>;

  function handleClick() {
    vibrate(12);
    onClick?.();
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

      {spine}
    </button>
    <HapticTap onTap={handleClick} />
    </div>
  );
}

const SHELF_VIEWS: { id: ShelfView; hebrew: string; english: string }[] = [
  { id: 'chalakim', hebrew: 'חלקים', english: 'By volume (Chalakim)' },
  { id: 'parshiyos', hebrew: 'פרשיות', english: 'By parsha (Parshiyos)' },
];

interface Props {
  view: ShelfView;
  onViewChange: (view: ShelfView) => void;
  learned: LearnedMap;
  hint: string;
  /** Sichos found by a search; books without any are dimmed */
  matchingIds?: Set<string> | null;
  /** Left out on a shared link, where the books are only for looking at */
  onOpen?: (book: Book) => void;
}

/** The wooden bookcase, on the home page and on shared links */
export default function Bookcase({ view, onViewChange, learned, hint, matchingIds, onOpen }: Props) {
  const books = BOOKS[view];

  // Each row of books sits on its own shelf (keep in step with the grid columns)
  const perShelf = useMediaQuery('(min-width: 640px)') ? 13 : 8;
  const shelves = useMemo(
    () => Array.from({ length: Math.ceil(books.length / perShelf) }, (_, i) =>
      books.slice(i * perShelf, (i + 1) * perShelf)),
    [books, perShelf]
  );

  return (
    <div className="bg-white rounded-2xl border border-[#ddd4c0] shadow-sm overflow-hidden">
      <div dir="rtl" className="bg-[#f7f3ed] px-4 sm:px-6 py-2.5 border-b border-[#ddd4c0] flex items-center justify-between gap-3">
        <span className="font-hebrew text-sm text-[#4a3f30] font-medium">
          לקוטי שיחות — {view === 'chalakim' ? `${books.length} חלקים` : `${books.length} ספרים`}
        </span>
        <div role="group" aria-label="Arrange the bookshelf by" className="flex flex-shrink-0 rounded-lg border border-[#ddd4c0] bg-white p-0.5">
          {SHELF_VIEWS.map(({ id, hebrew, english }) => (
            <div key={id} className="relative">
              <button
                onClick={() => onViewChange(id)}
                aria-pressed={view === id}
                aria-label={english}
                className={`rounded-md px-3.5 py-1.5 font-hebrew text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A]/40 ${
                  view === id ? 'bg-[#0B1F3A] text-white' : 'text-[#4a3f30] hover:text-[#0B1F3A]'
                }`}
              >
                {hebrew}
              </button>
              <HapticTap onTap={() => onViewChange(id)} />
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
                    onClick={onOpen && (() => onOpen(book))}
                    dimmed={!!matchingIds && !book.entries.some(e => matchingIds.has(e.sicha.id))} />
                ))}
              </div>
              <div className="bookcase-board" />
            </div>
          ))}
          <div className="bookcase-base" />
        </div>
      </div>
      <p className="text-xs text-[#4a3f30]/50 text-center py-4">{hint}</p>
    </div>
  );
}
