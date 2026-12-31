import { useState } from 'react';
import { usePdfPages } from '../lib/pdfPages';
import { HapticButton } from './Haptic';

/** The original on a sicha's page: the first page right away, the rest when asked for */
export default function PdfInline({ url }: { url: string }) {
  const [showAll, setShowAll] = useState(false);
  const { pages, total, loading, failed } = usePdfPages(url, showAll ? Infinity : 1);
  const hidden = total - pages.length;

  return (
    <>
      {pages.map((src, i) => (
        <img key={src} src={src} alt={`Page ${i + 1} of the original`} className={`block w-full ${i ? 'border-t-8 border-[#f4efe6]' : ''}`} />
      ))}
      {!pages.length && !failed && <div className="aspect-[7/10]" />}
      {failed && <p className="px-4 py-8 text-center text-sm text-[#4a3f30]">This PDF couldn't be opened. Check your internet and try again.</p>}
      {hidden > 0 && pages.length > 0 && !failed && (
        <div className="border-t border-[#ddd4c0] p-3">
          <HapticButton
            onClick={() => setShowAll(true)} disabled={showAll}
            outer="w-full" className="w-full rounded-xl bg-[#0B1F3A] py-2.5 text-sm font-medium text-white hover:bg-[#162d4f] disabled:opacity-60"
          >
            {showAll && loading ? 'Loading…' : `Show all ${total} pages`}
          </HapticButton>
        </div>
      )}
    </>
  );
}
