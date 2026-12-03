// 클라우드 동기화 (Supabase)
// .env 에 EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY 가 없으면
// 이 기기에만 저장하고, 로그인 화면은 건너뛰어요.
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { createClient, type Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { Data } from './types';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const cloudEnabled = Boolean(url && key);

export const supabase = cloudEnabled
  ? createClient(url!, key!, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
        flowType: 'pkce',
      },
    })
  : null;

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

/* ---------- 데이터 ---------- */
// 표: app_data (user_id + app 이 한 줄). 여러 앱이 같은 Supabase 프로젝트를 같이 써요.
// 만드는 SQL: supabase/schema.sql  ·  app 값은 app.json 의 slug
const APP = Constants.expoConfig?.slug ?? 'app';

export async function pullRemote(session: Session): Promise<{ data: Data; savedAt: number } | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('app_data').select('data, saved_at').eq('user_id', session.user.id).eq('app', APP).maybeSingle();
  if (error || !data) return null;
  return { data: data.data as Data, savedAt: Number(data.saved_at) };
}

export async function pushRemote(d: Data, savedAt: number) {
  if (!supabase) return;
  const { data: s } = await supabase.auth.getSession();
  if (!s.session) return;
  await supabase.from('app_data').upsert({ user_id: s.session.user.id, app: APP, data: d, saved_at: savedAt });
}

/* ---------- 로그인 ---------- */

export type Provider = 'kakao' | 'apple' | 'google';

export async function signInWithProvider(provider: Provider) {
  if (!supabase) return;
  const redirectTo = Linking.createURL('/');
  if (Platform.OS === 'web') {
    await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
    return;
  }
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: true } });
  if (error || !data.url) throw error ?? new Error('로그인 주소를 만들지 못했어요');
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type === 'success') {
    const code = new URL(res.url).searchParams.get('code');
    if (code) await supabase.auth.exchangeCodeForSession(code);
  }
}

/** 이메일 + 비밀번호 로그인 (메일 확인 없이 앱 안에서 끝나요) */
export async function signInWithEmail(email: string, password: string) {
  if (!supabase) return;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUpWithEmail(email: string, password: string) {
  if (!supabase) return;
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  // Supabase에서 '이메일 확인'이 켜져 있으면 세션이 바로 안 생겨요
  if (!data.session) throw new Error('confirm');
}

export async function signOut() {
  await supabase?.auth.signOut();
}
