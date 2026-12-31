import { useSyncExternalStore } from 'react';

// Chrome and Edge announce that the site can be installed and let a button open
// their own install window. Safari never does, so people there get the steps.
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallWay = 'prompt' | 'iphone' | 'android' | 'mac' | null;

const ua = navigator.userAgent;
// iPads report themselves as Macs, but Macs have no touch screen
export const isApplePhone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isMacSafari = /Macintosh/.test(ua) && /Version\/.*Safari/.test(ua) && !isApplePhone;

export function runsAsApp() {
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

let promptEvent: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  promptEvent = event as InstallPromptEvent;
  notify();
});
window.addEventListener('appinstalled', () => {
  installed = true;
  promptEvent = null;
  notify();
});

function installWay(): InstallWay {
  if (installed || runsAsApp()) return null;
  if (promptEvent) return 'prompt';
  if (isApplePhone) return 'iphone';
  if (/Android/.test(ua)) return 'android';
  return isMacSafari ? 'mac' : null;
}

export function useInstallWay(): InstallWay {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, installWay);
}

export async function openInstallPrompt() {
  const event = promptEvent;
  if (!event) return;
  promptEvent = null; // each event works once; the browser sends another if declined
  await event.prompt();
  await event.userChoice;
  notify();
}
