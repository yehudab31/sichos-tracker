import { useEffect, useState } from 'react';
import { runsAsApp } from '../lib/install';

// Phones bring a home-screen app back exactly as it was left, without loading it
// again, so an open app would stay on an old version. Each time it comes back,
// this compares the files the page uses with the ones the live site uses now.

const TRIED_KEY = 'sichos-update-tried';
const assetsIn = (html: string) => [...new Set(html.match(/\/assets\/[^"']+/g))].sort().join();
const runningAssets = assetsIn(document.head.innerHTML);

async function findNewVersion(): Promise<string | null> {
  try {
    const response = await fetch('/', { cache: 'no-store' });
    const latest = response.ok ? assetsIn(await response.text()) : '';
    return latest && latest !== runningAssets ? latest : null;
  } catch {
    return null; // offline
  }
}

function hasTypedText() {
  return [...document.querySelectorAll('input, textarea')]
    .some((field) => (field as HTMLInputElement).value !== '' && !['checkbox', 'radio'].includes((field as HTMLInputElement).type));
}

/** Reloads into a new version if the person hasn't started using the app; otherwise returns true so they can choose when. */
export function useAppUpdate(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !runsAsApp()) return;
    let touched = false;
    const onTouch = () => { touched = true; };

    async function check() {
      const latest = await findNewVersion();
      if (!latest || document.visibilityState !== 'visible') return;
      // Once per version, so a slow connection that serves the saved page can't cause a loop
      if (touched || hasTypedText() || sessionStorage.getItem(TRIED_KEY) === latest) {
        setReady(true);
        return;
      }
      sessionStorage.setItem(TRIED_KEY, latest);
      window.location.reload();
    }
    function onVisible() {
      if (document.visibilityState !== 'visible') return;
      touched = false;
      void check();
    }

    void check();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', check);
    window.addEventListener('pointerdown', onTouch);
    window.addEventListener('keydown', onTouch);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', check);
      window.removeEventListener('pointerdown', onTouch);
      window.removeEventListener('keydown', onTouch);
    };
  }, []);

  return ready;
}
