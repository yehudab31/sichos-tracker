import { SAMPLE_VOLUMES, type Sicha, type Volume } from '../data/sampleData';
import { PARSHA_BOOKS } from '../data/parshiyos';

export type ShelfView = 'chalakim' | 'parshiyos';

/** One sefer on the shelf. Both shelves use the same sichos, so progress is shared. */
export interface Book {
  key: string;
  /** Heading of the open book, and its tooltip */
  name: string;
  /** Large lettering on the spine, one entry per parsha */
  spine: string[];
  /** Small lines at the top, under the name of the set */
  subtitle?: string;
  /** Small lines under the large lettering: the volume's Chumashim or the parsha's special days */
  details: string[];
  entries: { sicha: Sicha; volId: number }[];
}

export const HEB_NUMS: Record<number, string> = {
  1:'א', 2:'ב', 3:'ג', 4:'ד', 5:'ה', 6:'ו', 7:'ז', 8:'ח', 9:'ט', 10:'י',
  11:'יא', 12:'יב', 13:'יג', 14:'יד', 15:'טו', 16:'טז', 17:'יז', 18:'יח', 19:'יט', 20:'כ',
  21:'כא', 22:'כב', 23:'כג', 24:'כד', 25:'כה', 26:'כו', 27:'כז', 28:'כח', 29:'כט', 30:'ל',
  31:'לא', 32:'לב', 33:'לג', 34:'לד', 35:'לה', 36:'לו', 37:'לז', 38:'לח', 39:'לט',
};

const SEFER_ORDER = ['בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים'];

const seferOfSicha = new Map(PARSHA_BOOKS.flatMap((b) => b.sichos.map((id) => [id, b.sefer] as const)));

function volumeBook(volume: Volume): Book {
  const num = HEB_NUMS[volume.id] ?? String(volume.id);
  const found = new Set(volume.sichos.map((s) => seferOfSicha.get(s.id)));
  return {
    key: String(volume.id),
    name: `חלק ${num}`,
    spine: [`חלק ${num}`],
    details: SEFER_ORDER.filter((s) => found.has(s)),
    entries: volume.sichos.map((sicha) => ({ sicha, volId: volume.id })),
  };
}

const allEntries = new Map(
  SAMPLE_VOLUMES.flatMap((v) => v.sichos.map((sicha) => [sicha.id, { sicha, volId: v.id }] as const))
);

export const BOOKS: Record<ShelfView, Book[]> = {
  chalakim: SAMPLE_VOLUMES.map(volumeBook),
  parshiyos: PARSHA_BOOKS.map((b) => ({
    key: `parsha-${b.name}`,
    name: b.name,
    spine: b.name.split(' - '),
    subtitle: b.sefer,
    details: b.specialDays,
    entries: b.sichos.flatMap((id) => allEntries.get(id) ?? []),
  })),
};

export function pageProgress(book: Book, learned: Record<string, boolean>) {
  let total = 0, done = 0;
  for (const { sicha } of book.entries) {
    total += sicha.pageCount;
    if (learned[sicha.id]) done += sicha.pageCount;
  }
  const percent = total === 0 ? 0 : (done / total) * 100;
  // A started book always shows something, and only a finished one shows 100
  return { total, done, percent: done === 0 || done === total ? Math.round(percent) : Math.min(99, Math.max(1, Math.round(percent))) };
}
