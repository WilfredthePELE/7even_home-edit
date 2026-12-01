/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export type User = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
};

const configured=!!SUPABASE_URL && !!SUPABASE_ANON_KEY;
const unavailable=()=>Promise.resolve({data:{session:null,user:null},error:new Error('Supabase OAuth is not configured')});
export const supabase = configured ? createClient(SUPABASE_URL,SUPABASE_ANON_KEY) : {
 auth:{getSession:unavailable,signInWithOAuth:unavailable,signOut:unavailable,onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
} as unknown as ReturnType<typeof createClient>;

export const onAuthStateChanged = (callback: (user: User | null) => void) => {
  const { data } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
    callback(session?.user ?? null);
  });
  return () => {
    try { data.subscription?.unsubscribe(); } catch {}
  };
};

export const logout = () => supabase.auth.signOut().catch(() => {});
