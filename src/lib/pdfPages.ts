import { useEffect, useRef, useState } from 'react';
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

// The offline copy skips built files whose name starts with "pdf" (vite.config.ts),
// since they are large. Keep this file's name that way.

GlobalWorkerOptions.workerSrc = workerUrl;

// Wide enough to stay sharp when zoomed in on a phone
const PAGE_WIDTH = 1400;

async function drawPage(doc: PDFDocumentProxy, n: number) {
  const page = await doc.getPage(n);
  const viewport = page.getViewport({ scale: PAGE_WIDTH / page.getViewport({ scale: 1 }).width });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
  canvas.width = canvas.height = 0; // phones allow little canvas memory
  if (!blob) throw new Error('PDF page could not be drawn');
  return URL.createObjectURL(blob);
}

/** Draws a PDF's pages as pictures, one after another, up to `limit` pages. */
export function usePdfPages(url: string, limit = Infinity) {
  const [pages, setPages] = useState<string[]>([]);
  const [file, setFile] = useState<{ data: ArrayBuffer; doc: PDFDocumentProxy } | null>(null);
  const [failed, setFailed] = useState(false);
  const made = useRef<string[]>([]);

  useEffect(() => {
    let stopped = false;
    let doc: PDFDocumentProxy | undefined;
    setPages([]);
    setFile(null);
    setFailed(false);
    (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`PDF: ${response.status}`);
      const data = await response.arrayBuffer();
      if (stopped) return;
      doc = await getDocument({ data: data.slice(0) }).promise;
      if (stopped) void doc.destroy();
      else setFile({ data, doc });
    })().catch(() => { if (!stopped) setFailed(true); });
    return () => {
      stopped = true;
      void doc?.destroy();
      made.current.forEach((src) => URL.revokeObjectURL(src));
      made.current = [];
    };
  }, [url]);

  const total = file?.doc.numPages ?? 0;
  const waiting = !!file && pages.length < Math.min(limit, total);

  useEffect(() => {
    if (!file || !waiting) return;
    let stopped = false;
    drawPage(file.doc, pages.length + 1)
      .then((src) => {
        if (stopped) URL.revokeObjectURL(src);
        else {
          made.current.push(src);
          setPages([...made.current]);
        }
      })
      .catch(() => { if (!stopped) setFailed(true); });
    return () => { stopped = true; };
  }, [file, waiting, pages.length]);

  return { pages, total, data: file?.data ?? null, failed, loading: !failed && (!file || waiting) };
}
