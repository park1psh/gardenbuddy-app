import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type AuthValue = { user: User | { id: string; email: string } | null; loading: boolean; configured: boolean; signIn: (email: string, password: string) => Promise<string | null>; signUp: (email: string, password: string) => Promise<{ error: string | null; confirmationRequired: boolean }>; continueAsDemo: () => Promise<void>; signOut: () => Promise<void> };
const AuthContext = createContext<AuthValue | null>(null);
const DEMO_KEY = 'gardenbuddy.demo-user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthValue['user']>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!supabase) {
      AsyncStorage.getItem(DEMO_KEY).then((email) => { if (email) setUser({ id: `demo:${email}`, email }); }).finally(() => setLoading(false));
      return;
    }
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null)).finally(() => setLoading(false));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session: Session | null) => setUser(session?.user ?? null));
    const appState = AppState.addEventListener('change', (state) => { if (state === 'active') void supabase?.auth.startAutoRefresh(); else void supabase?.auth.stopAutoRefresh(); });
    return () => { subscription.unsubscribe(); appState.remove(); };
  }, []);

  const value = useMemo<AuthValue>(() => ({
    user, loading, configured: isSupabaseConfigured,
    async signIn(email, password) {
      if (supabase) { const { error } = await supabase.auth.signInWithPassword({ email, password }); return error?.message ?? null; }
      if (password.length < 6) return '비밀번호는 6자 이상 입력해 주세요.';
      await AsyncStorage.setItem(DEMO_KEY, email.trim().toLowerCase());
      setUser({ id: `demo:${email.trim().toLowerCase()}`, email: email.trim().toLowerCase() });
      return null;
    },
    async signUp(email, password) {
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        return { error: error?.message ?? null, confirmationRequired: !error && !data.session };
      }
      if (password.length < 6) return { error: '비밀번호는 6자 이상 입력해 주세요.', confirmationRequired: false };
      await AsyncStorage.setItem(DEMO_KEY, email.trim().toLowerCase());
      setUser({ id: `demo:${email.trim().toLowerCase()}`, email: email.trim().toLowerCase() });
      return { error: null, confirmationRequired: false };
    },
    async continueAsDemo() {
      const email = 'demo@gardenbuddy.local';
      await AsyncStorage.setItem(DEMO_KEY, email);
      setUser({ id: `demo:${email}`, email });
    },
    async signOut() {
      if (supabase) await supabase.auth.signOut();
      else { await AsyncStorage.removeItem(DEMO_KEY); setUser(null); }
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used inside AuthProvider'); return value; }
