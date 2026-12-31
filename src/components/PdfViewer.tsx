import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

// Wide enough to stay sharp when zoomed in on a phone
const PAGE_WIDTH = 1400;

// The installed app has no browser bar, so a PDF opened directly would leave no way back
export default function PdfViewer({ url, title, onClose }: { url: string; title: string; onClose: () => void }) {
  const [pages, setPages] = useState<string[]>([]);
  const [status, setStatus] = useState<'loading' | 'done' | 'failed'>('loading');
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // The phone's own Back closes the PDF instead of leaving the app
  useEffect(() => {
    if (!history.state?.pdf) history.pushState({ pdf: true }, '');
    const close = () => onCloseRef.current();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') history.back(); };
    window.addEventListener('popstate', close);
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('popstate', close);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    let stopped = false;
    const made: string[] = [];
    const task = getDocument({ url });
    (async () => {
      const doc = await task.promise;
      for (let n = 1; n <= doc.numPages && !stopped; n++) {
        const page = await doc.getPage(n);
        const viewport = page.getViewport({ scale: PAGE_WIDTH / page.getViewport({ scale: 1 }).width });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
        canvas.width = canvas.height = 0; // phones allow little canvas memory
        if (stopped || !blob) break;
        made.push(URL.createObjectURL(blob));
        setPages([...made]);
      }
      if (!stopped) setStatus('done');
    })().catch(() => { if (!stopped) setStatus('failed'); });
    return () => {
      stopped = true;
      task.destroy();
      made.forEach((src) => URL.revokeObjectURL(src));
    };
  }, [url]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[70] flex flex-col bg-[#eee8de]">
      <div
        className="flex items-center justify-between gap-3 border-b border-[#ddd4c0] bg-white px-4 pb-2"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.5rem)' }}
      >
        <button ref={closeRef} onClick={() => history.back()} className="flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[#0B1F3A] hover:bg-[#f7f3ed]">
          <X size={18} /> Close
        </button>
        <span dir="rtl" className="truncate font-serif text-sm font-semibold text-[#1c1610]">{title}</span>
      </div>
      <div className="flex-1 overflow-auto p-2">
        {pages.map((src, i) => (
          <img key={src} src={src} alt={`Page ${i + 1}`} className="mx-auto mb-2 block w-full max-w-3xl bg-white shadow" />
        ))}
        {status === 'loading' && <p className="py-8 text-center text-sm text-[#4a3f30]">Loading…</p>}
        {status === 'failed' && <p className="py-8 text-center text-sm text-[#4a3f30]">This PDF couldn't be opened. Check your internet and try again.</p>}
      </div>
    </div>,
    document.body
  );
}
