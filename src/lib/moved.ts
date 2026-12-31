import { runsAsApp } from './install';
import { OLD_HOST, SITE_URL } from './site';
import { getStoredUser } from './supabase';

// Browsers keep saved progress separately for each address. So the old address
// sends people here with a guest's marks in the part of the link after "#",
// which stays on the device and never reaches a server.

const GUEST_KEYS = { l: 'sichos-tracker-learned', f: 'sichos-favorites', b: 'sichos-bookmarks' } as const;
const VIEW_KEY = 'sichos-shelf-view';
const RECEIVED_KEY = 'sichos-moved-in';
const PENDING_PREFIX = 'sichos-pending-';
const PREFIX = '#moved=';

type Marks = Record<string, boolean>;
type Payload = Partial<Record<keyof typeof GUEST_KEYS, string[]>> & { view?: string; account?: boolean };

const readMarks = (key: string): Marks => JSON.parse(localStorage.getItem(key) ?? '{}') ?? {};

// Read right away, since a login that has run out is removed moments after opening
const hadAccountHere = getStoredUser() !== null;

/** The new address, carrying whatever this browser has saved. */
export function newAddress(): string {
  try {
    const payload: Payload = {};
    for (const [short, key] of Object.entries(GUEST_KEYS) as [keyof typeof GUEST_KEYS, string][]) {
      const ids = Object.entries(readMarks(key)).filter(([, on]) => on).map(([id]) => id);
      if (ids.length) payload[short] = ids;
    }
    const view = localStorage.getItem(VIEW_KEY);
    if (view) payload.view = view;
    if (hadAccountHere) payload.account = true;
    return Object.keys(payload).length ? SITE_URL + PREFIX + btoa(JSON.stringify(payload)) : SITE_URL;
  } catch {
    return SITE_URL;
  }
}

export const isOldAddress = window.location.hostname === OLD_HOST;

/** An installed app can't follow the move by itself, so it shows a notice instead. */
export const showMovedNotice = isOldAddress && runsAsApp();

function hasUnsentChanges() {
  return Object.keys(localStorage).some((key) => key.startsWith(PENDING_PREFIX)
    && Object.values(JSON.parse(localStorage.getItem(key) ?? '{}')).some((marks) => Object.keys(marks as Marks).length));
}

export async function leaveOldAddress() {
  if (!isOldAddress || runsAsApp()) return;
  try {
    // Only go if the new address can be reached from this device
    await fetch(`${SITE_URL}favicon.png`, { mode: 'no-cors', cache: 'no-store' });
    // Changes made offline are being sent to the account now; move on a later visit
    if (hasUnsentChanges()) return;
    window.location.replace(newAddress());
  } catch { /* offline, or the new address isn't reachable: stay here */ }
}

/** Saves marks that came along from the old address. True if the person had been logged in there. */
function receive(): boolean {
  const { hash, pathname, search } = window.location;
  if (!hash.startsWith(PREFIX)) return false;
  window.history.replaceState(null, '', pathname + search);
  try {
    const raw = hash.slice(PREFIX.length);
    const payload = JSON.parse(atob(raw)) as Payload;
    // Opening the old address again brings the same marks, which may have been changed here since
    if (localStorage.getItem(RECEIVED_KEY) !== raw) {
      for (const [short, key] of Object.entries(GUEST_KEYS) as [keyof typeof GUEST_KEYS, string][]) {
        const ids = (payload[short] ?? []).filter((id) => /^\d+-\d+$/.test(id));
        if (!ids.length) continue;
        localStorage.setItem(key, JSON.stringify({ ...readMarks(key), ...Object.fromEntries(ids.map((id) => [id, true])) }));
      }
      if (payload.view === 'parshiyos' && !localStorage.getItem(VIEW_KEY)) localStorage.setItem(VIEW_KEY, payload.view);
      localStorage.setItem(RECEIVED_KEY, raw);
    }
    return !!payload.account;
  } catch {
    return false;
  }
}

export const hadAccountAtOldAddress = receive();
