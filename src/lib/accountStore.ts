import { supabase } from './supabase';

// A copy of the account's marks is kept on the device so the app opens without
// internet. Changes wait in a pending list until the server has accepted them.

export type Marks = Record<string, boolean>;
export type MarkKind = 'learned' | 'favorite' | 'bookmark';
export type MarkTable = 'learned' | 'stars';
type Pending = Partial<Record<MarkKind, Marks>>;

const CACHE_PREFIX = 'sichos-account-';
const PENDING_PREFIX = 'sichos-pending-';
const PAGE_SIZE = 1000; // Supabase returns at most this many rows per request
const DUPLICATE_ROW = '23505';

// Holds values the browser refuses to store (private mode, storage full)
const memory = new Map<string, string>();

function read<T>(key: string): T | null {
  try {
    const raw = memory.get(key) ?? localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  try {
    localStorage.setItem(key, raw);
    memory.delete(key);
  } catch {
    memory.set(key, raw);
  }
}

const cacheKey = (userId: string, kind: MarkKind) => `${CACHE_PREFIX}${userId}-${kind}`;
const readPending = (userId: string) => read<Pending>(PENDING_PREFIX + userId) ?? {};

/** The device's copy with unsent changes applied, or null if there is none yet. */
export function readMarks(userId: string, kind: MarkKind): Marks | null {
  const cached = read<Marks>(cacheKey(userId, kind));
  const pending = readPending(userId)[kind];
  return cached || pending ? { ...cached, ...pending } : null;
}

export function clearAccountCopies() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(CACHE_PREFIX)) localStorage.removeItem(key);
    }
  } catch { /* storage unavailable */ }
}

let edits = 0;

export function setMark(userId: string, kind: MarkKind, id: string, on: boolean) {
  edits++;
  const cached = read<Marks>(cacheKey(userId, kind));
  if (cached) write(cacheKey(userId, kind), { ...cached, [id]: on });
  const pending = readPending(userId);
  write(PENDING_PREFIX + userId, { ...pending, [kind]: { ...pending[kind], [id]: on } });
  void sendPending(userId);
}

// Without a session, requests run as a visitor: reads come back empty and
// deletes do nothing, both without an error. So never sync without one.
async function canSync(userId: string) {
  if (!navigator.onLine) return false;
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user.id === userId;
}

async function sendMark(userId: string, kind: MarkKind, id: string, on: boolean) {
  if (kind === 'learned') {
    const table = supabase.from('user_sicha_progress');
    const { error } = on
      ? await table.upsert(
          { user_id: userId, sicha_id: id, learned: true, learned_at: new Date().toISOString() },
          { onConflict: 'user_id,sicha_id' }
        )
      : await table.delete().eq('user_id', userId).eq('sicha_id', id);
    return !error;
  }
  const table = supabase.from('user_sicha_stars');
  const { error } = on
    ? await table.upsert({ user_id: userId, sicha_id: id, type: kind })
    : await table.delete().eq('user_id', userId).eq('sicha_id', id).eq('type', kind);
  return !error || error.code === DUPLICATE_ROW;
}

async function sendAll(userId: string) {
  if (Object.values(readPending(userId)).every((m) => Object.keys(m).length === 0)) return;
  if (!(await canSync(userId))) return;
  for (const [kind, marks] of Object.entries(readPending(userId)) as [MarkKind, Marks][]) {
    for (const [id, on] of Object.entries(marks)) {
      if (!navigator.onLine) return;
      if (!(await sendMark(userId, kind, id, on))) continue;
      // Keep it if it was changed again while this was being sent
      const latest = readPending(userId);
      if (latest[kind]?.[id] === on) {
        delete latest[kind][id];
        write(PENDING_PREFIX + userId, latest);
      }
    }
  }
}

const sending = new Map<string, { done: Promise<void>; again: boolean }>();

function sendPending(userId: string): Promise<void> {
  const current = sending.get(userId);
  if (current) {
    current.again = true;
    return current.done;
  }
  const job = { done: Promise.resolve(), again: false };
  sending.set(userId, job);
  job.done = (async () => {
    try {
      do {
        job.again = false;
        await sendAll(userId);
      } while (job.again);
    } catch { /* still pending, sent on the next sync */ } finally {
      sending.delete(userId);
    }
  })();
  return job.done;
}

/** Every row, a page at a time, or null if a request failed. */
export async function fetchRows(userId: string, table: MarkTable, client = supabase) {
  const rows: { sicha_id: string; type?: string }[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = table === 'learned'
      ? await client.from('user_sicha_progress').select('sicha_id')
          .eq('user_id', userId).eq('learned', true).order('sicha_id').range(from, to)
      : await client.from('user_sicha_stars').select('sicha_id, type')
          .eq('user_id', userId).order('sicha_id').order('type').range(from, to);
    if (error || !data) return null;
    rows.push(...data);
    if (data.length < PAGE_SIZE) return rows;
  }
}

/** Sends waiting changes, then refreshes the device's copy. False if it couldn't. */
async function syncMarks(userId: string, table: MarkTable): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt++) {
    await sendPending(userId);
    if (!(await canSync(userId))) return false;
    const before = edits;
    const rows = await fetchRows(userId, table);
    if (!rows) return false;
    if (edits !== before) continue; // the answer may predate a newer change

    const kinds: MarkKind[] = table === 'learned' ? ['learned'] : ['favorite', 'bookmark'];
    for (const kind of kinds) {
      const marks: Marks = {};
      for (const row of rows) {
        if (table === 'learned' || row.type === kind) marks[row.sicha_id] = true;
      }
      write(cacheKey(userId, kind), marks);
    }
    return true;
  }
  return false;
}

/** Syncs now and whenever the connection returns. Calls back after each try. */
export function keepSynced(userId: string, table: MarkTable, onSynced: () => void): () => void {
  let active = true;
  let upToDate = false;

  async function sync() {
    upToDate = await syncMarks(userId, table).catch(() => false);
    if (active) onSynced();
  }
  function retry() {
    if (document.visibilityState !== 'visible') return;
    if (upToDate) void sendPending(userId);
    else void sync();
  }

  void sync();
  window.addEventListener('online', sync);
  document.addEventListener('visibilitychange', retry);
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
    // Deferred: calling Supabase from inside this callback can deadlock
    if (event === 'TOKEN_REFRESHED') setTimeout(retry, 0);
  });

  return () => {
    active = false;
    window.removeEventListener('online', sync);
    document.removeEventListener('visibilitychange', retry);
    subscription.unsubscribe();
  };
}
