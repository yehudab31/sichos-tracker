// Makes anything marked data-press look pushed in while a finger is on it. Plain
// CSS :active is skipped by iPhones on quick taps, so a tap always shows for a moment.
const SHOW_AFTER_MS = 50; // a finger that starts scrolling shouldn't light things up
const SHOW_FOR_MS = 170;

export function startPressFeel() {
  let release: (() => void) | null = null;

  document.addEventListener('pointerdown', (event) => {
    release?.();
    const element = (event.target as Element).closest?.<HTMLElement>('[data-press]');
    if (!element || event.button !== 0) return;

    let shownAt = 0;
    const show = () => { shownAt = performance.now(); element.dataset.pressed = ''; };
    const hide = () => { delete element.dataset.pressed; };
    const timer = setTimeout(show, SHOW_AFTER_MS);

    const end = (e?: Event) => {
      clearTimeout(timer);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', end);
      release = null;
      if (e?.type !== 'pointerup') return hide();
      if (!shownAt) show();
      setTimeout(hide, Math.max(0, SHOW_FOR_MS - (performance.now() - shownAt)));
    };
    release = end;
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  }, { passive: true });
}
