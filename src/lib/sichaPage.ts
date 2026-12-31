import { SAMPLE_VOLUMES, type Sicha } from '../data/sampleData';
import { PARSHA_BOOKS } from '../data/parshiyos';
import { TORAH_RECORDINGS } from '../data/english';
import { englishName } from './sichaNames';
import { englishUrl, shiurUrl } from './sichaLinks';

// What a sicha's own page says. Used by the page in the app and by the build,
// which writes the same words into /sicha/<id>/index.html for Google.

export interface SichaEntry { sicha: Sicha; volId: number }

export const sichaPath = (id: string) => `/sicha/${id}`;
export const sichaIdFromPath = (path: string) => path.match(/^\/sicha\/(\d+-\d+)\/?$/)?.[1] ?? null;

export const ALL_SICHOS: SichaEntry[] = SAMPLE_VOLUMES.flatMap((v) => v.sichos.map((sicha) => ({ sicha, volId: v.id })));
const byId = new Map(ALL_SICHOS.map((entry) => [entry.sicha.id, entry]));
export const findSicha = (id: string | null) => (id && byId.get(id)) || null;

const booksOf = new Map(PARSHA_BOOKS.flatMap((book) => book.sichos.map((id) => [id, book] as const)));

export function sichaDetails({ sicha, volId }: SichaEntry) {
  const name = englishName(sicha.title);
  const page = sicha.pageRef.match(/ע[^0-9]*(\d+)/)?.[1];
  const place = `Likkutei Sichos, Volume ${volId}${page ? `, page ${page}` : ''}`;
  const length = `${sicha.pageCount} ${sicha.pageCount === 1 ? 'page' : 'pages'}`;
  const hasShiur = sicha.id in TORAH_RECORDINGS;
  const shiur = shiurUrl(sicha);
  const hasEnglish = englishUrl(sicha) !== null;

  const index = ALL_SICHOS.findIndex((entry) => entry.sicha.id === sicha.id);
  const neighbor = (offset: number) => {
    const entry = ALL_SICHOS[index + offset];
    return entry?.volId === volId ? entry : null;
  };
  const book = booksOf.get(sicha.id);
  const bookName = book?.name.split(' - ').map((n) => englishName(n.replace('כי ', ''))).join('-') ?? '';
  const more = book ? book.sichos.filter((id) => id !== sicha.id).flatMap((id) => byId.get(id) ?? []) : [];

  return {
    name, page, place, length, hasShiur, shiur, hasEnglish, bookName, more,
    previous: neighbor(-1), next: neighbor(1),
    pageTitle: `${name}: Likkutei Sichos Volume ${volId}${page ? `, Page ${page}` : ''} | My Sichos Tracker`,
    offers: ['the original PDF', (hasShiur || shiur) && 'an audio shiur', hasEnglish && 'the English translation', 'an AI summary']
      .filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1'),
  };
}
