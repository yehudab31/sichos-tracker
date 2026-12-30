import { useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Bookmark, Star } from 'lucide-react';
import type { Sicha } from '../data/sampleData';
import { animateSlime } from '../lib/slimeFill';
import HapticTap, { vibrate } from './HapticTap';
import Tooltip from './Tooltip';

interface Props {
  sicha: Sicha;
  volId: number;
  volLabel?: string;
  isLearned: boolean;
  isFav: boolean;
  isBook: boolean;
  onToggle: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}

function getDachUrl(sicha: Sicha, volId: number): string {
  const m = sicha.pageRef?.match(/ע[^0-9]*(\d+)/);
  return m
    ? `https://dach.dev/book/likkutei-sichos/viewer/${m[1]}_${volId}`
    : `https://dach.dev/book/likkutei-sichos/toc?volume=${volId}`;
}

export function DachIcon({ size = 15 }: { size?: number }) {
  return (
    <span className="inline-flex items-start" dir="ltr" aria-hidden="true">
      <BookOpen size={size} />
      <ArrowUpRight size={Math.round(size * 0.7)} strokeWidth={2.75} className="-ml-px -mt-0.5" />
    </span>
  );
}

const ACTION = 'h-8 rounded-lg flex items-center justify-center transition-colors';

export default function SichaRow({
  sicha, volId, volLabel, isLearned, isFav, isBook, onToggle, onToggleFavorite, onToggleBookmark,
}: Props) {
  // Only animate on a click, not when an already-learned row first appears
  const [bounce, setBounce] = useState(false);
  const fillRef = useRef<HTMLDivElement>(null);

  function handleToggle() {
    setBounce(!isLearned);
    if (fillRef.current) animateSlime(fillRef.current, !isLearned);
    vibrate(15);
    onToggle(sicha.id);
  }

  const favLabel  = isFav ? 'Remove from favorites' : 'Add to favorites';
  const bookLabel = isBook ? 'Remove from bookmarks' : 'Add to bookmarks';

  return (
    <div
      dir="rtl"
      className={`relative isolate flex items-center gap-1.5 px-4 py-3 border-b border-[#f0ebe3] last:border-b-0 transition-colors ${isLearned ? '' : 'hover:bg-[#f7f3ed]'}`}
    >
      {/* Navy shading that spreads across the line from the checkbox */}
      <div ref={fillRef} className={`learned-fill ${isLearned ? 'is-learned' : ''}`} aria-hidden="true" />

      <div className="relative flex flex-1 min-w-0 items-center gap-1.5">
      <button
        onClick={handleToggle}
        role="checkbox"
        aria-checked={isLearned}
        aria-label={`Learned: ${sicha.title}`}
        className="relative z-10 flex-shrink-0 p-1 -m-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A]/40"
      >
        <span
          className={`learned-box ${isLearned ? 'is-learned' : ''} ${bounce ? 'is-bouncing' : ''}`}
          onAnimationEnd={(e) => { if (e.target === e.currentTarget) setBounce(false); }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path className="check-edge" d="M6.5 12.6l3.7 3.7 7.4-8.1" /><path d="M6.5 12.6l3.7 3.7 7.4-8.1" />
          </svg>
        </span>
      </button>

      {/* Title + pageRef */}
      <button onClick={handleToggle} tabIndex={-1} className="flex-1 min-w-0 text-right mr-1.5" dir="rtl">
        <div className={`text-sm font-semibold font-serif truncate transition-colors duration-500 ${isLearned ? 'text-[#0B1F3A]' : 'text-[#1c1610]'}`}>
          {sicha.title}
        </div>
        {(sicha.pageRef || volLabel) && (
          <div className="flex items-center gap-1.5 mt-0.5">
            {sicha.pageRef && <span className="text-xs text-[#4a3f30]/60">{sicha.pageRef}</span>}
            {volLabel && <span className="text-[10px] bg-[#f0ebe3] text-[#4a3f30] px-1.5 py-0.5 rounded font-serif">{volLabel}</span>}
          </div>
        )}
      </button>

      <HapticTap onTap={handleToggle} />
      </div>

      {/* pp */}
      <div className="flex-shrink-0" dir="ltr">
        <span className="text-xs font-medium text-[#4a3f30]">{sicha.pageCount}</span>
        <span className="text-[10px] text-[#4a3f30]/60 ml-0.5">pp</span>
      </div>

      <Tooltip label={favLabel}>
        <button onClick={() => onToggleFavorite(sicha.id)} aria-label={favLabel} className={`${ACTION} w-8 hover:bg-[#fff8e1]`}>
          <Star size={15} className={isFav ? 'text-amber-400' : 'text-[#b8ab93]'} fill={isFav ? '#fbbf24' : 'none'} />
        </button>
      </Tooltip>

      <Tooltip label={bookLabel}>
        <button onClick={() => onToggleBookmark(sicha.id)} aria-label={bookLabel} className={`${ACTION} w-8 hover:bg-[#e8f4ff]`}>
          <Bookmark size={15} className={isBook ? 'text-blue-400' : 'text-[#b8ab93]'} fill={isBook ? '#60a5fa' : 'none'} />
        </button>
      </Tooltip>

      <Tooltip label="Learn on dach.dev">
        <a
          href={getDachUrl(sicha, volId)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Learn on dach.dev (opens in a new tab)"
          className={`${ACTION} w-9 text-[#4a3f30]/70 hover:text-[#0B1F3A] hover:bg-[#eee8de]`}
        >
          <DachIcon />
        </a>
      </Tooltip>
    </div>
  );
}
