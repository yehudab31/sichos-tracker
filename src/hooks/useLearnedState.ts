import { useState, useEffect, useCallback, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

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
  const isMounted = useRef(true);
  // Returning to the tab yields a new user object for the same person. Depending
  // on the id avoids a reload that would reset the page's scroll position.
  const userId = user?.id;

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  // Load progress
  useEffect(() => {
    if (!userId) {
      setLearned(readLocalStorage());
      setLoading(false);
      return;
    }

    setLoading(true);
    supabase
      .from('user_sicha_progress')
      .select('sicha_id, learned')
      .eq('user_id', userId)
      .eq('learned', true)
      .then(({ data }) => {
        if (!isMounted.current) return;
        const map: LearnedMap = {};
        if (data) {
          for (const row of data) {
            map[row.sicha_id] = true;
          }
        }
        setLearned(map);
        setLoading(false);
      });
  }, [userId]);

  const toggle = useCallback((id: string) => {
    setLearned((prev) => {
      const next = { ...prev, [id]: !prev[id] };

      if (userId) {
        if (next[id]) {
          supabase
            .from('user_sicha_progress')
            .upsert(
              { user_id: userId, sicha_id: id, learned: true, learned_at: new Date().toISOString() },
              { onConflict: 'user_id,sicha_id' }
            )
            .then(() => {});
        } else {
          supabase
            .from('user_sicha_progress')
            .delete()
            .eq('user_id', userId)
            .eq('sicha_id', id)
            .then(() => {});
        }
      } else {
        writeLocalStorage(next);
      }

      return next;
    });
  }, [userId]);

  return [learned, toggle, loading];
}
