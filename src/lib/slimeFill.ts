// Animates the navy shade of a learned row as one solid, uneven shape that
// oozes out of the checkbox (right side, rows are RTL) with rounded drips.

const ORIGIN = 28;      // checkbox centre, px from the right edge
const EDGE_POINTS = 44;
const FRAMES = 40;

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

function slimeFrames(w: number, h: number): string[] {
  const rand = (min: number, max: number) => min + Math.random() * (max - min);
  const reach = Math.min(w * 0.2, 110);
  const drips = [0.14, 0.5, 0.86].map((y) => ({
    y: y + rand(-0.06, 0.06),
    half: rand(0.2, 0.29),
    phase: rand(0, Math.PI * 2),
    speed: rand(3, 5.5),
  }));

  return Array.from({ length: FRAMES + 1 }, (_, f) => {
    const t = f / FRAMES;
    const front = smooth(t) * (w - ORIGIN + reach + 4);
    const size = smooth(front / 60);             // first a blob around the checkbox
    const length = reach * smooth(front / 130);  // then the drips stretch out
    const points: string[] = [];

    for (let i = 0; i <= EDGE_POINTS; i++) {
      const y = i / EDGE_POINTS;
      // Soft maximum of rounded bumps, so the dips between drips stay smooth
      let sum = 0;
      for (const d of drips) {
        const lead = 0.68 + 0.32 * Math.sin(d.phase + d.speed * t);
        const dist = (y - d.y) / d.half;
        sum += Math.exp(7 * lead * Math.sqrt(Math.max(0, 1 - dist * dist)));
      }
      const bump = Math.min(1, Math.max(0, Math.log(sum / drips.length) / 7));
      const x = w - ORIGIN - Math.max(0, front - length * (1 - bump));
      points.push(`${x.toFixed(1)}px ${(h / 2 + (y - 0.5) * (h + 2) * size).toFixed(1)}px`);
    }
    const right = w - ORIGIN + (ORIGIN + 1) * size;
    const half = (h / 2 + 1) * size;
    points.push(`${right.toFixed(1)}px ${(h / 2 + half).toFixed(1)}px`, `${right.toFixed(1)}px ${(h / 2 - half).toFixed(1)}px`);
    return `polygon(${points.join(',')})`;
  });
}

export function animateSlime(el: HTMLElement, filling: boolean) {
  if (!el.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.getAnimations().forEach((a) => a.cancel());
  const frames = slimeFrames(el.offsetWidth, el.offsetHeight);
  if (!filling) frames.reverse();
  el.animate(
    { clipPath: frames },
    filling ? { duration: 1900, delay: 220, fill: 'backwards' } : { duration: 450 }
  );
}
