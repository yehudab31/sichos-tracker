import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type MouseEvent } from 'react';
import { BookOpen, Bookmark, ChevronLeft, FileText, Headphones, Languages, Star } from 'lucide-react';
import type { Sicha } from '../data/sampleData';
import { runsAsApp } from '../lib/install';
import { dachUrl, englishUrl, pdfUrl, shiurUrl } from '../lib/sichaLinks';
import { animateSlime } from '../lib/slimeFill';
import { HapticLink } from './Haptic';
import HapticTap, { vibrate } from './HapticTap';
import SichaLink from './SichaLink';
import Tooltip from './Tooltip';

interface PdfProps { url: string; title: string; onClose: () => void }

// Loaded only when needed. A missing file (no internet, or a newer version was
// published while the app stayed open) must not take the whole page down.
export const PdfViewer = lazy<ComponentType<PdfProps>>(() => import('./PdfViewer').catch(() => ({ default: PdfUnavailable })));

function PdfUnavailable({ onClose }: PdfProps) {
  useEffect(() => {
    alert("The PDF couldn't be opened. Check your internet, then close the app and open it again.");
    onClose();
  }, [onClose]);
  return null;
}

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

const ACTION = 'h-10 w-9 flex items-center justify-center';
const LINK = 'sicha-button h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-[13px] font-medium';

export default function SichaRow({
  sicha, volId, volLabel, isLearned, isFav, isBook, onToggle, onToggleFavorite, onToggleBookmark,
}: Props) {
  // Only animate on a click, not when an already-learned row first appears
  const [bounce, setBounce] = useState(false);
  const fillRef = useRef<HTMLDivElement>(null);
  const [showPdf, setShowPdf] = useState(false);
  const english = englishUrl(sicha);
  const shiur = english ? null : shiurUrl(sicha);

  function handleToggle() {
    setBounce(!isLearned);
    if (fillRef.current) animateSlime(fillRef.current, !isLearned);
    vibrate(15);
    onToggle(sicha.id);
  }

  function handleFavorite() {
    vibrate(10);
    onToggleFavorite(sicha.id);
  }

  function handleBookmark() {
    vibrate(10);
    onToggleBookmark(sicha.id);
  }

  function openPdf(e: MouseEvent) {
    if (!runsAsApp()) return; // a browser opens it in its own tab
    e.preventDefault();
    setShowPdf(true);
  }

  const favLabel  = isFav ? 'Remove from favorites' : 'Add to favorites';
  const bookLabel = isBook ? 'Remove from bookmarks' : 'Add to bookmarks';

  return (
    <div
      dir="rtl"
      className="sicha-card relative isolate px-3.5 pt-2.5 pb-3"
    >
      {/* Navy shading that spreads across the line from the checkbox */}
      <div ref={fillRef} className={`learned-fill ${isLearned ? 'is-learned' : ''}`} aria-hidden="true" />

      <div className="flex items-center gap-2 pb-2.5 border-b border-[#4a3f30]/10">
      <div data-press="card" className="relative flex-shrink-0 -my-1 -ms-2">
      <button
        onClick={handleToggle}
        role="checkbox"
        aria-checked={isLearned}
        aria-label={`Learned: ${sicha.title}`}
        className="flex h-11 w-11 items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A]/40"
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

      <HapticTap onTap={handleToggle} />
      </div>

      {/* Title + pageRef: opens the sicha's own page */}
      <div data-press="card" className="flex flex-1 min-w-0">
      <SichaLink id={sicha.id} outer="flex-1 min-w-0" className="flex-1 min-w-0 text-right rounded-lg" dir="rtl">
        <div className={`text-lg leading-snug font-semibold font-hebrew transition-colors duration-500 ${isLearned ? 'text-[#0B1F3A]' : 'text-[#1c1610]'}`}>
          {sicha.title}
          <ChevronLeft size={15} aria-hidden="true" className="inline-block ms-1 text-[#b8ab93]" />
        </div>
        <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-[#8f8577]">
          {sicha.pageRef && <><span className="font-hebrew text-[13px]">{sicha.pageRef}</span><span aria-hidden="true">·</span></>}
          <bdi dir="ltr">{sicha.pageCount} {sicha.pageCount === 1 ? 'page' : 'pages'}</bdi>
          {volLabel && <span className="text-[10px] bg-[#f0ebe3] text-[#4a3f30] px-1.5 py-0.5 rounded font-hebrew">{volLabel}</span>}
        </div>
      </SichaLink>
      </div>

      <div dir="ltr" className="flex flex-shrink-0 -ml-2">
        <Tooltip label={bookLabel}>
          <span data-press="icon" className="sicha-icon relative text-blue-400">
          <button onClick={handleBookmark} aria-label={bookLabel} className={ACTION}>
            <Bookmark size={17} className={isBook ? 'text-blue-400' : 'text-[#b8ab93]'} fill={isBook ? '#60a5fa' : 'none'} />
          </button>
          <HapticTap onTap={handleBookmark} />
          </span>
        </Tooltip>
        <Tooltip label={favLabel}>
          <span data-press="icon" className="sicha-icon relative text-amber-400">
          <button onClick={handleFavorite} aria-label={favLabel} className={ACTION}>
            <Star size={17} className={isFav ? 'text-amber-400' : 'text-[#b8ab93]'} fill={isFav ? '#fbbf24' : 'none'} />
          </button>
          <HapticTap onTap={handleFavorite} />
          </span>
        </Tooltip>
      </div>
      </div>

      <div dir="ltr" className="flex gap-2 pt-2.5">
        <Tooltip label="Summary on dach.dev">
          <HapticLink data-press="button" href={dachUrl(sicha, volId)} target="_blank" rel="noopener noreferrer" aria-label="Dach.dev: summary (opens in a new tab)" className={LINK}>
            <BookOpen size={15} aria-hidden="true" /> Dach
          </HapticLink>
        </Tooltip>
        <Tooltip label="The original sicha">
          <HapticLink data-press="button" href={pdfUrl(sicha)} onClick={openPdf} target="_blank" rel="noopener noreferrer" aria-label="PDF: the original" className={LINK}>
            <FileText size={15} aria-hidden="true" /> PDF
          </HapticLink>
        </Tooltip>
        {english && (
          <Tooltip label="Full English translation">
            <HapticLink data-press="button" href={english} target="_blank" rel="noopener noreferrer" aria-label="English: full translation (opens in a new tab)" className={LINK}>
              <Languages size={15} aria-hidden="true" /> English
            </HapticLink>
          </Tooltip>
        )}
        {shiur && (
          <Tooltip label="Audio shiur with an English summary">
            <HapticLink data-press="button" href={shiur} target="_blank" rel="noopener noreferrer" aria-label="Shiur: audio with an English summary (opens in a new tab)" className={LINK}>
              <Headphones size={15} aria-hidden="true" /> Shiur
            </HapticLink>
          </Tooltip>
        )}
      </div>

      {showPdf && (
        <Suspense fallback={null}>
          <PdfViewer url={pdfUrl(sicha)} title={[sicha.title, sicha.pageRef].filter(Boolean).join(' · ')} onClose={() => setShowPdf(false)} />
        </Suspense>
      )}
    </div>
  );
}
