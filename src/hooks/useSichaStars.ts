import { useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { keepSynced, readMarks, setMark } from '../lib/accountStore';

export type StarsMap = Record<string, boolean>;

const LOCAL_KEYS = { favorite: 'sichos-favorites', bookmark: 'sichos-bookmarks' } as const;

function readLocalStars(type: keyof typeof LOCAL_KEYS): StarsMap {
  try {
    const raw = localStorage.getItem(LOCAL_KEYS[type]);
    return raw ? (JSON.parse(raw) as StarsMap) : {};
  } catch {
    return {};
  }
}

function localStarRows() {
  return (['favorite', 'bookmark'] as const).flatMap((type) =>
    Object.entries(readLocalStars(type)).filter(([, on]) => on).map(([sicha_id]) => ({ sicha_id, type }))
  );
}

export function hasLocalStars(): boolean {
  return localStarRows().length > 0;
}

export function clearLocalStars() {
  try {
    localStorage.removeItem(LOCAL_KEYS.favorite);
    localStorage.removeItem(LOCAL_KEYS.bookmark);
  } catch { /* storage unavailable */ }
}

export async function importLocalStarsToSupabase(user: User): Promise<void> {
  const local = localStarRows();
  if (local.length === 0) return;

  const { data, error } = await supabase
    .from('user_sicha_stars')
    .select('sicha_id, type')
    .eq('user_id', user.id);
  if (error) throw error;

  // Only add what the account doesn't already have
  const existing = new Set((data ?? []).map((r) => `${r.type}:${r.sicha_id}`));
  const rows = local
    .filter((r) => !existing.has(`${r.type}:${r.sicha_id}`))
    .map((r) => ({ user_id: user.id, ...r }));
  if (rows.length === 0) return;

  const { error: insertError } = await supabase.from('user_sicha_stars').insert(rows);
  if (insertError) throw insertError;
}

export function useSichaStars(user: User | null) {
  const [favorites,  setFavorites]  = useState<StarsMap>({});
  const [bookmarks,  setBookmarks]  = useState<StarsMap>({});

  // The id, not the object: see useLearnedState
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      setFavorites(readLocalStars('favorite'));
      setBookmarks(readLocalStars('bookmark'));
      return;
    }
    const show = () => {
      setFavorites(readMarks(userId, 'favorite') ?? {});
      setBookmarks(readMarks(userId, 'bookmark') ?? {});
    };
    show();
    return keepSynced(userId, 'stars', show);
  }, [userId]);

  function toggle(sichaId: string, type: 'favorite' | 'bookmark') {
    const current = type === 'favorite' ? favorites : bookmarks;
    const setter  = type === 'favorite' ? setFavorites : setBookmarks;

    const isOn   = !!current[sichaId];
    const updated = { ...current };
    if (isOn) delete updated[sichaId];
    else updated[sichaId] = true;
    setter(updated);

    if (userId) {
      setMark(userId, type, sichaId, !isOn);
    } else {
      try { localStorage.setItem(LOCAL_KEYS[type], JSON.stringify(updated)); } catch { /* storage unavailable */ }
    }
  }

  return {
    favorites,
    bookmarks,
    toggleFavorite: (id: string) => toggle(id, 'favorite'),
    toggleBookmark: (id: string) => toggle(id, 'bookmark'),
  };
}
