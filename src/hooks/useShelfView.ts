import { useState } from 'react';
import { vibrate } from '../components/HapticTap';
import type { ShelfView } from '../lib/books';

const VIEW_KEY = 'sichos-shelf-view';

/** Whether the shelf is arranged by volume or by parsha, remembered on this device */
export function useShelfView() {
  const [view, setView] = useState<ShelfView>(() => {
    try { return localStorage.getItem(VIEW_KEY) === 'parshiyos' ? 'parshiyos' : 'chalakim'; } catch { return 'chalakim'; }
  });

  function changeView(next: ShelfView) {
    vibrate(12);
    setView(next);
    try { localStorage.setItem(VIEW_KEY, next); } catch { /* storage unavailable */ }
  }

  return [view, changeView] as const;
}
