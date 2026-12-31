import { ENGLISH_ELSEWHERE, SHIUR_ONLY, TORAH_RECORDINGS } from '../data/english';
import type { Sicha } from '../data/sampleData';

export function dachUrl(sicha: Sicha, volId: number): string {
  const m = sicha.pageRef?.match(/ע[^0-9]*(\d+)/);
  return m
    ? `https://dach.dev/book/likkutei-sichos/viewer/${m[1]}_${volId}`
    : `https://dach.dev/book/likkutei-sichos/toc?volume=${volId}`;
}

/** Straightened scan of the original, kept in public/pdf by sicha id */
export const pdfUrl = (sicha: Sicha) => `/pdf/${sicha.id}.pdf`;

const torahRecordings = (page: string) => `https://www.torahrecordings.com/likutei-sichos/${page}`;

/** The full English translation, or null where we only know of summaries */
export function englishUrl(sicha: Sicha): string | null {
  const page = TORAH_RECORDINGS[sicha.id];
  return page ? torahRecordings(page) : ENGLISH_ELSEWHERE[sicha.id] ?? null;
}

/** A shiur with an English write-up, for sichos Torah Recordings hasn't fully translated */
export function shiurUrl(sicha: Sicha): string | null {
  return SHIUR_ONLY.has(sicha.id)
    ? torahRecordings(sicha.id.split('-').map((n) => n.padStart(3, '0')).join('/'))
    : null;
}
