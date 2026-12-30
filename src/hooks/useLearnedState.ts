import { useState, useEffect, useCallback, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { keepSynced, readMarks, setMark } from '../lib/accountStore';

const STORAGE_KEY = 'sichos-tracker-learned';

export type LearnedMap = Record<string, boolean>;

function readLocalStorage(): LearnedMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LearnedMap) : {};
  } catch {
    return {};
  }
}

function writeLocalStorage(map: LearnedMap) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch { /* storage unavailable */ }
}

export function clearLocalProgress() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage unavailable */ }
}

export function hasLocalProgress(): boolean {
  const map = readLocalStorage();
  return Object.values(map).some(Boolean);
}

export async function importLocalProgressToSupabase(user: User): Promise<void> {
  const map = readLocalStorage();
  const ids = Object.entries(map).filter(([, v]) => v).map(([id]) => id);
  if (ids.length === 0) return;

  const rows = ids.map((sichaId) => ({
    user_id: user.id,
    sicha_id: sichaId,
    learned: true,
    learned_at: new Date().toISOString(),
  }));

  const { error } = await supabase
    .from('user_sicha_progress')
    .upsert(rows, { onConflict: 'user_id,sicha_id' });
  if (error) throw error;
}

export function useLearnedState(user: User | null): [LearnedMap, (id: string) => void, boolean] {
  const [learned, setLearned] = useState<LearnedMap>({});
  const [loading, setLoading] = useState(true);
  const latest = useRef(learned);
  // Returning to the tab yields a new user object for the same person. Depending
  // on the id avoids a reload that would reset the page's scroll position.
  const userId = user?.id;

  const show = useCallback((map: LearnedMap) => {
    latest.current = map;
    setLearned(map);
  }, []);

  useEffect(() => {
    if (!userId) {
      show(readLocalStorage());
      setLoading(false);
      return;
    }

    const saved = readMarks(userId, 'learned');
    show(saved ?? {});
    setLoading(!saved);
    return keepSynced(userId, 'learned', () => {
      show(readMarks(userId, 'learned') ?? {});
      setLoading(false);
    });
  }, [userId, show]);

  const toggle = useCallback((id: string) => {
    const on = !latest.current[id];
    const next = { ...latest.current, [id]: on };
    show(next);
    if (userId) setMark(userId, 'learned', id, on);
    else writeLocalStorage(next);
  }, [userId, show]);

  return [learned, toggle, loading];
}
