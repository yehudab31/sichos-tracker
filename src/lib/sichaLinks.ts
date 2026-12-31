import { ENGLISH_PDFS, TORAH_RECORDINGS } from '../data/english';
import type { Sicha } from '../data/sampleData';

export function dachUrl(sicha: Sicha, volId: number): string {
  const m = sicha.pageRef?.match(/ע[^0-9]*(\d+)/);
  return m
    ? `https://dach.dev/book/likkutei-sichos/viewer/${m[1]}_${volId}`
    : `https://dach.dev/book/likkutei-sichos/toc?volume=${volId}`;
}

/** Straightened scan of the original, kept in public/pdf by sicha id */
export const pdfUrl = (sicha: Sicha) => `/pdf/${sicha.id}.pdf`;

/** The full English translation, or null where we only know of summaries */
export function englishUrl(sicha: Sicha): string | null {
  const page = TORAH_RECORDINGS[sicha.id];
  return page
    ? `https://www.torahrecordings.com/likutei-sichos/${page}`
    : ENGLISH_PDFS[sicha.id] ?? null;
}
