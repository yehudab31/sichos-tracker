import { useSyncExternalStore } from 'react';
import { findSicha, sichaIdFromPath, sichaPath } from '../lib/sichaPage';

const CHANGED = 'sicha-route';

function go(path: string, state: object) {
  history.pushState(state, '', path);
  window.dispatchEvent(new Event(CHANGED));
}

/** Opens a sicha's own page without reloading; Back returns to where the person was. */
export function openSicha(id: string) {
  // How many steps back the bookshelf is; unknown when a sicha was opened from a link
  const fromShelf = !sichaIdFromPath(location.pathname);
  const depth: number | undefined = fromShelf ? 1 : history.state?.depth && history.state.depth + 1;
  go(sichaPath(id), { depth });
}

/** Goes back to the bookshelf as it was left, even after moving through several sichos */
export function goToShelf() {
  if (!sichaIdFromPath(location.pathname)) return;
  if (history.state?.depth) history.go(-history.state.depth);
  else go('/', {});
}

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

/** The sicha whose page is open, or null on the rest of the site */
export function useSichaRoute() {
  const path = useSyncExternalStore(subscribe, () => location.pathname);
  return findSicha(sichaIdFromPath(path));
}
