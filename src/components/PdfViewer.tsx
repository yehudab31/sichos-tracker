import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, X } from 'lucide-react';
import { getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { isApplePhone } from '../lib/install';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { HapticButton } from './Haptic';

GlobalWorkerOptions.workerSrc = workerUrl;

// Wide enough to stay sharp when zoomed in on a phone
const PAGE_WIDTH = 1400;

/** e.g. "לקוטי שיחות בראשית ח״ג ע׳ 747.pdf"; file names can't hold quote marks */
function fileName(title: string) {
  const name = title.replace(/"/g, '״').replace(/'/g, '׳').replace(/ · /g, ' ').replace(/[\\/:*?<>|]/g, '-');
  return `לקוטי שיחות ${name}.pdf`;
}

// iPhones save through the share window ("Save to Files"); elsewhere it downloads
function saveFile(file: File) {
  if (isApplePhone && navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file] }).catch(() => { /* closed without saving */ });
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

const SaveIcon = isApplePhone ? Share : Download;

// The installed app has no browser bar, so a PDF opened directly would leave no way back
export default function PdfViewer({ url, title, onClose }: { url: string; title: string; onClose: () => void }) {
  const [pages, setPages] = useState<string[]>([]);
  const [status, setStatus] = useState<'loading' | 'done' | 'failed'>('loading');
  const [file, setFile] = useState<File | null>(null);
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
    let task: PDFDocumentLoadingTask | undefined;
    (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`PDF: ${response.status}`);
      const data = await response.arrayBuffer();
      if (stopped) return;
      setFile(new File([data], fileName(title), { type: 'application/pdf' }));
      task = getDocument({ data: data.slice(0) });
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
      task?.destroy();
      made.forEach((src) => URL.revokeObjectURL(src));
    };
  }, [url, title]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="below-toolbar fixed inset-0 z-[70] flex flex-col bg-[#eee8de]">
      <div
        className="flex items-center justify-between gap-3 border-b border-[#ddd4c0] bg-white px-4 pb-2"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.5rem)' }}
      >
        <HapticButton ref={closeRef} onClick={() => history.back()} className="flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[#0B1F3A] hover:bg-[#f7f3ed]">
          <X size={18} /> Close
        </HapticButton>
        <span dir="rtl" className="min-w-0 flex-1 truncate text-center font-hebrew text-base font-semibold text-[#1c1610]">{title}</span>
        <HapticButton onClick={() => file && saveFile(file)} disabled={!file} className="flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[#0B1F3A] hover:bg-[#f7f3ed] disabled:opacity-40">
          <SaveIcon size={18} /> Save
        </HapticButton>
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
