import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { S } from '@/lib/strings';
import type { Profile } from '@/types/db';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  initializing: boolean;
  init: () => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
  return (data as Profile) ?? null;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  initializing: true,

  init: () => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const profile = session ? await fetchProfile(session.user.id) : null;
      set({ session, profile, initializing: false });
    });

    supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session) {
        set({ session: null, profile: null });
        return;
      }
      // لا نعيد جلب الملف إذا كان محمّلاً لنفس المستخدم (تجديد التوكن مثلاً)
      const current = get();
      if (current.profile?.id === session.user.id) {
        set({ session });
        return;
      }
      const profile = await fetchProfile(session.user.id);
      set({ session, profile });
    });
  },

  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session) return S.loginError;
    const profile = await fetchProfile(data.session.user.id);
    if (!profile || !profile.is_active) {
      await supabase.auth.signOut();
      return S.accountDisabled;
    }
    set({ session: data.session, profile });
    return null;
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, profile: null });
  },
}));
