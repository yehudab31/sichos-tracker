import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type MouseEvent } from 'react';
import { BookOpen, Bookmark, FileText, Languages, Star } from 'lucide-react';
import type { Sicha } from '../data/sampleData';
import { runsAsApp } from '../lib/install';
import { dachUrl, englishUrl, pdfUrl } from '../lib/sichaLinks';
import { animateSlime } from '../lib/slimeFill';
import HapticTap, { vibrate } from './HapticTap';
import Tooltip from './Tooltip';

interface PdfProps { url: string; title: string; onClose: () => void }

// Loaded only when needed. A missing file (no internet, or a newer version was
// published while the app stayed open) must not take the whole page down.
const PdfViewer = lazy<ComponentType<PdfProps>>(() => import('./PdfViewer').catch(() => ({ default: PdfUnavailable })));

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

const ACTION = 'h-10 w-6 min-[360px]:w-7 flex items-center justify-center';
const LINK = 'sicha-button h-11 w-10 min-[360px]:w-[43px] rounded-xl flex flex-col items-center justify-center gap-1 text-[9.5px] leading-none font-medium';

export default function SichaRow({
  sicha, volId, volLabel, isLearned, isFav, isBook, onToggle, onToggleFavorite, onToggleBookmark,
}: Props) {
  // Only animate on a click, not when an already-learned row first appears
  const [bounce, setBounce] = useState(false);
  const fillRef = useRef<HTMLDivElement>(null);
  const [showPdf, setShowPdf] = useState(false);
  const english = englishUrl(sicha);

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
    vibrate(10);
    if (!runsAsApp()) return; // a browser opens it in its own tab
    e.preventDefault();
    setShowPdf(true);
  }

  const favLabel  = isFav ? 'Remove from favorites' : 'Add to favorites';
  const bookLabel = isBook ? 'Remove from bookmarks' : 'Add to bookmarks';

  return (
    <div
      dir="rtl"
      className="sicha-card relative isolate flex items-center gap-2 px-2.5 sm:px-3.5 py-2.5"
    >
      {/* Navy shading that spreads across the line from the checkbox */}
      <div ref={fillRef} className={`learned-fill ${isLearned ? 'is-learned' : ''}`} aria-hidden="true" />

      <div data-press="card" className="relative flex flex-1 min-w-0 items-center gap-1.5">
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
        <div className="leading-tight">
          <span className={`text-base font-semibold font-hebrew transition-colors duration-500 ${isLearned ? 'text-[#0B1F3A]' : 'text-[#1c1610]'}`}>
            {sicha.title}
          </span>{' '}
          <bdi dir="ltr" className="whitespace-nowrap text-[11px] text-[#a39a8c]">
            {sicha.pageCount} {sicha.pageCount === 1 ? 'page' : 'pages'}
          </bdi>
        </div>
        {(sicha.pageRef || volLabel) && (
          <div className="flex items-center gap-1.5 mt-0.5">
            {sicha.pageRef && <span className="font-hebrew text-xs text-[#4a3f30]/60">{sicha.pageRef}</span>}
            {volLabel && <span className="text-[10px] bg-[#f0ebe3] text-[#4a3f30] px-1.5 py-0.5 rounded font-hebrew">{volLabel}</span>}
          </div>
        )}
      </button>

      <HapticTap onTap={handleToggle} />
      </div>

      <div dir="ltr" className="flex flex-shrink-0 items-center gap-1">
        <Tooltip label="Summary on dach.dev">
          <a data-press="button" onClick={() => vibrate(10)} href={dachUrl(sicha, volId)} target="_blank" rel="noopener noreferrer" aria-label="Dach.dev: summary (opens in a new tab)" className={LINK}>
            <BookOpen size={16} aria-hidden="true" /> Dach
          </a>
        </Tooltip>
        <Tooltip label="The original sicha">
          <a data-press="button" href={pdfUrl(sicha)} onClick={openPdf} target="_blank" rel="noopener noreferrer" aria-label="PDF: the original" className={LINK}>
            <FileText size={16} aria-hidden="true" /> PDF
          </a>
        </Tooltip>
        {english ? (
          <Tooltip label="Full English translation">
            <a data-press="button" onClick={() => vibrate(10)} href={english} target="_blank" rel="noopener noreferrer" aria-label="English: full translation (opens in a new tab)" className={LINK}>
              <Languages size={16} aria-hidden="true" /> English
            </a>
          </Tooltip>
        ) : (
          <span aria-hidden="true" className={`${LINK} invisible`} /> // keeps the buttons lined up
        )}

        <div className="flex">
          <Tooltip label={favLabel}>
            <span data-press="icon" className="sicha-icon relative text-amber-400">
            <button onClick={handleFavorite} aria-label={favLabel} className={ACTION}>
              <Star size={17} className={isFav ? 'text-amber-400' : 'text-[#b8ab93]'} fill={isFav ? '#fbbf24' : 'none'} />
            </button>
            <HapticTap onTap={handleFavorite} />
            </span>
          </Tooltip>
          <Tooltip label={bookLabel}>
            <span data-press="icon" className="sicha-icon relative text-blue-400">
            <button onClick={handleBookmark} aria-label={bookLabel} className={ACTION}>
              <Bookmark size={17} className={isBook ? 'text-blue-400' : 'text-[#b8ab93]'} fill={isBook ? '#60a5fa' : 'none'} />
            </button>
            <HapticTap onTap={handleBookmark} />
            </span>
          </Tooltip>
        </div>
      </div>

      {showPdf && (
        <Suspense fallback={null}>
          <PdfViewer url={pdfUrl(sicha)} title={[sicha.title, sicha.pageRef].filter(Boolean).join(' · ')} onClose={() => setShowPdf(false)} />
        </Suspense>
      )}
    </div>
  );
}
