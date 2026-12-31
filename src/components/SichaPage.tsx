import { lazy, Suspense, useEffect, useLayoutEffect, useState, type ComponentType, type MouseEvent } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, Check, FileText, Headphones, Languages, Star } from 'lucide-react';
import { goToShelf } from '../hooks/useSichaRoute';
import { runsAsApp } from '../lib/install';
import { dachUrl, englishUrl, pdfUrl } from '../lib/sichaLinks';
import { sichaDetails, type SichaEntry } from '../lib/sichaPage';
import { HapticButton, HapticLink } from './Haptic';
import { vibrate } from './HapticTap';
import SichaLink from './SichaLink';
import { PdfViewer } from './SichaRow';

const PdfInline = lazy<ComponentType<{ url: string }>>(() => import('./PdfInline').catch(() => ({ default: PdfMissing })));

function PdfMissing() {
  return <p className="px-4 py-8 text-center text-sm text-[#4a3f30]">This PDF couldn't be opened. Check your internet and try again.</p>;
}

const MORE_AT_FIRST = 5;
const LINK = 'sicha-button h-10 px-3.5 rounded-xl inline-flex items-center gap-1.5 text-sm font-medium';

interface Props {
  entry: SichaEntry;
  /** False until saved progress has arrived, so a tap can't be overwritten by it */
  ready: boolean;
  isLearned: boolean;
  isFav: boolean;
  isBook: boolean;
  onToggle: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}

export default function SichaPage({ entry, ready, isLearned, isFav, isBook, onToggle, onToggleFavorite, onToggleBookmark }: Props) {
  const { sicha, volId } = entry;
  const details = sichaDetails(entry);
  const english = englishUrl(sicha);
  const [summary, setSummary] = useState<string | null>(null);
  const [showPdf, setShowPdf] = useState(false);
  const [showMore, setShowMore] = useState(false);

  useLayoutEffect(() => { window.scrollTo(0, 0); }, []);

  useEffect(() => {
    const before = document.title;
    document.title = details.pageTitle;
    return () => { document.title = before; };
  }, [details.pageTitle]);

  useEffect(() => {
    const plain = `Learn it here with ${details.offers}.`;
    import('../data/summaries').then(({ SUMMARIES }) => setSummary(SUMMARIES[sicha.id] ?? plain), () => setSummary(plain));
  }, [sicha.id, details.offers]);

  function openPdf(e: MouseEvent) {
    if (!runsAsApp()) return; // a browser opens it in its own tab
    e.preventDefault();
    setShowPdf(true);
  }

  const favLabel = isFav ? 'Remove from favorites' : 'Add to favorites';
  const bookLabel = isBook ? 'Remove from bookmarks' : 'Add to bookmarks';
  const more = showMore ? details.more : details.more.slice(0, MORE_AT_FIRST);

  return (
    <article className="sicha-page max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-14">
      <HapticButton onClick={goToShelf} className="flex items-center gap-1.5 py-1 text-sm font-medium text-[#0B1F3A] hover:underline">
        <ArrowLeft size={14} /> Back to bookshelf
      </HapticButton>

      <div className="mt-4 grid items-start gap-7 md:grid-cols-2 md:gap-x-10 md:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-4">
            <h1 className="font-serif text-3xl font-semibold leading-tight text-[#1c1610]">{details.name}</h1>
            <p dir="rtl" lang="he" className="font-hebrew text-3xl font-semibold leading-tight text-[#1c1610]">{sicha.title}</p>
          </div>
          <p className="mt-2 text-sm text-[#8f8577]">{details.place} · {details.length}</p>
          <p className="mt-4 min-h-[4.5rem] leading-relaxed text-[#4a3f30]">{summary}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            <HapticButton
              data-press="button" onClick={() => { vibrate(15); onToggle(sicha.id); }} disabled={!ready} role="checkbox" aria-checked={isLearned}
              className={`h-11 px-4 rounded-xl inline-flex items-center gap-2 text-sm font-medium border border-[#0B1F3A] transition-colors duration-300 ${isLearned ? 'bg-[#0B1F3A] text-white' : 'bg-white text-[#0B1F3A]'}`}
            >
              <span className={`flex h-[18px] w-[18px] items-center justify-center rounded-md border-2 ${isLearned ? 'border-white' : 'border-[#0B1F3A]'}`}>
                {isLearned && <Check size={12} strokeWidth={4} />}
              </span>
              {isLearned ? 'Learned' : 'Mark as learned'}
            </HapticButton>
            <HapticButton data-press="button" onClick={() => onToggleBookmark(sicha.id)} disabled={!ready} aria-label={bookLabel} title={bookLabel} aria-pressed={isBook} className="sicha-button flex h-11 w-11 items-center justify-center rounded-xl">
              <Bookmark size={18} className={isBook ? 'text-blue-400' : ''} fill={isBook ? '#60a5fa' : 'none'} />
            </HapticButton>
            <HapticButton data-press="button" onClick={() => onToggleFavorite(sicha.id)} disabled={!ready} aria-label={favLabel} title={favLabel} aria-pressed={isFav} className="sicha-button flex h-11 w-11 items-center justify-center rounded-xl">
              <Star size={18} className={isFav ? 'text-amber-400' : ''} fill={isFav ? '#fbbf24' : 'none'} />
            </HapticButton>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <HapticLink data-press="button" href={dachUrl(sicha, volId)} target="_blank" rel="noopener noreferrer" title="AI summary on dach.dev" className={LINK}>
              <BookOpen size={15} aria-hidden="true" /> Dach
            </HapticLink>
            <HapticLink data-press="button" href={pdfUrl(sicha)} onClick={openPdf} target="_blank" rel="noopener noreferrer" title="The original sicha" className={LINK}>
              <FileText size={15} aria-hidden="true" /> PDF
            </HapticLink>
            {english && (
              <HapticLink data-press="button" href={english} target="_blank" rel="noopener noreferrer" title={details.hasShiur ? 'English translation and audio shiur' : 'English translation'} className={LINK}>
                <Languages size={15} aria-hidden="true" /> {details.hasShiur ? 'English + Shiur' : 'English'}
              </HapticLink>
            )}
            {details.shiur && (
              <HapticLink data-press="button" href={details.shiur} target="_blank" rel="noopener noreferrer" title="Audio shiur with an English summary" className={LINK}>
                <Headphones size={15} aria-hidden="true" /> Shiur
              </HapticLink>
            )}
          </div>
        </div>

        <section aria-label="The original" className="overflow-hidden rounded-2xl border border-[#e9e1d2] bg-white shadow-sm md:col-start-2 md:row-span-2 md:row-start-1">
          <h2 className="border-b border-[#eee6d8] px-4 py-3 text-sm font-semibold text-[#1c1610]">The original</h2>
          <Suspense fallback={<div className="aspect-[7/10]" />}>
            <PdfInline url={pdfUrl(sicha)} />
          </Suspense>
        </section>

        <div className="min-w-0 md:col-start-1">
          <nav aria-label="Nearby sichos" className="flex flex-wrap justify-between gap-2">
            {details.previous ? (
              <SichaLink id={details.previous.sicha.id} data-press="button" className={LINK}>
                <ArrowLeft size={15} aria-hidden="true" /> {sichaDetails(details.previous).name}
              </SichaLink>
            ) : <span />}
            {details.next && (
              <SichaLink id={details.next.sicha.id} data-press="button" className={LINK}>
                {sichaDetails(details.next).name} <ArrowRight size={15} aria-hidden="true" />
              </SichaLink>
            )}
          </nav>

          {more.length > 0 && (
            <>
              <h2 className="mt-7 mb-3 text-lg font-semibold tracking-tight text-[#1c1610]">More sichos on {details.bookName}</h2>
              <ul className="space-y-2">
                {more.map((other) => {
                  const its = sichaDetails(other);
                  return (
                    <li key={other.sicha.id} className="flex">
                      <SichaLink id={other.sicha.id} data-press="button" outer="flex-1 min-w-0" className="sicha-button flex flex-1 min-w-0 items-center justify-between gap-3 rounded-xl px-4 py-2.5">
                        <span className="text-[13px] text-[#8f8577]">Volume {other.volId}{its.page && `, page ${its.page}`} · {its.length}</span>
                        <span dir="rtl" lang="he" className="font-hebrew text-lg font-semibold">{other.sicha.title}</span>
                      </SichaLink>
                    </li>
                  );
                })}
              </ul>
              {details.more.length > more.length && (
                <HapticButton onClick={() => setShowMore(true)} outer="mt-3" className="py-1 text-sm font-medium text-[#0B1F3A] underline">
                  Show all {details.more.length}
                </HapticButton>
              )}
            </>
          )}
        </div>
      </div>

      {showPdf && (
        <Suspense fallback={null}>
          <PdfViewer url={pdfUrl(sicha)} title={`${sicha.title} · ${sicha.pageRef}`} onClose={() => setShowPdf(false)} />
        </Suspense>
      )}
    </article>
  );
}
