import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { HapticLink } from './Haptic';
import { openSicha } from '../hooks/useSichaRoute';
import { sichaPath } from '../lib/sichaPage';

/** A link to a sicha's own page. A plain tap opens it in place; Ctrl-click still opens a new tab. */
export default function SichaLink({ id, ...props }: { id: string; outer?: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  function handleClick(e: MouseEvent) {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openSicha(id);
  }
  return <HapticLink {...props} href={sichaPath(id)} onClick={handleClick} />;
}
