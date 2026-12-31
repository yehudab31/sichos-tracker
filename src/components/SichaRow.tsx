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

const ACTION = 'h-8 rounded-lg flex items-center justify-center transition-colors';
const LINK = 'h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 border border-[#ddd4c0] bg-white text-xs font-medium text-[#0B1F3A] hover:bg-[#f7f3ed] hover:border-[#b8ab93] transition-colors';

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
      className={`relative isolate px-4 py-3 border-b border-[#f0ebe3] last:border-b-0 transition-colors ${isLearned ? '' : 'hover:bg-[#f7f3ed]'}`}
    >
      {/* Navy shading that spreads across the line from the checkbox */}
      <div ref={fillRef} className={`learned-fill ${isLearned ? 'is-learned' : ''}`} aria-hidden="true" />

      <div className="flex items-center gap-1.5">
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
        <div className={`text-sm font-semibold font-hebrew truncate transition-colors duration-500 ${isLearned ? 'text-[#0B1F3A]' : 'text-[#1c1610]'}`}>
          {sicha.title}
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

      </div>

      <div dir="ltr" className="mt-2 flex justify-end gap-1.5 pr-9">
        <Tooltip label="Summary on dach.dev">
          <a href={dachUrl(sicha, volId)} target="_blank" rel="noopener noreferrer" aria-label="Dach.dev: summary (opens in a new tab)" className={LINK}>
            <BookOpen size={13} aria-hidden="true" /> Dach.dev
          </a>
        </Tooltip>
        <Tooltip label="The original sicha">
          <a href={pdfUrl(sicha)} onClick={openPdf} target="_blank" rel="noopener noreferrer" aria-label="PDF: the original" className={LINK}>
            <FileText size={13} aria-hidden="true" /> PDF
          </a>
        </Tooltip>
        {english && (
          <Tooltip label="Full English translation">
            <a href={english} target="_blank" rel="noopener noreferrer" aria-label="English: full translation (opens in a new tab)" className={LINK}>
              <Languages size={13} aria-hidden="true" /> English
            </a>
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
