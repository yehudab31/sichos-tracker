import { useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, getStoredUser } from '../lib/supabase';
import { clearAccountCopies } from '../lib/accountStore';

interface AuthState {
  user: User | null;
  loading: boolean;
}

export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(getStoredUser);
  const [loading, setLoading] = useState(!user);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? getStoredUser());
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        clearAccountCopies();
        setUser(null);
      } else {
        setUser(session?.user ?? getStoredUser());
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return { user, loading };
}
