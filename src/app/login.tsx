import { Redirect, router } from 'expo-router';
import { ChevronLeft, Mail } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useStore } from '@/lib/store';
import { signInWithEmail, signInWithProvider, signUpWithEmail, useSession, type Provider } from '@/lib/sync';
import { BottomBar, Button, Field, IconBtn, Screen, TextBtn, TopBar, Txt, useColors, FORM_MAX } from '@/ui/kit';

const SOCIAL = false;

const KakaoMark = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24"><Path fill="#000000" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.3-2.8c.5.1.9.1 1.4.1 5.5 0 10-3.6 10-8s-4.5-8-10-8z" /></Svg>
);
const AppleMark = () => (
  <Svg width={17} height={20} viewBox="0 0 17 20"><Path fill="#FFFFFF" d="M14.1 10.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8C4.2 5.1 2.7 6 1.8 7.5c-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.5 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.3.8 1.4 0 2.3-1.2 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.2zM11.6 3.3c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z" /></Svg>
);
const GoogleMark = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24">
    <Path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
    <Path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
    <Path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z" />
    <Path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z" />
  </Svg>
);

function Social({ bg, fg, border, icon, label, onPress, flex }: { bg: string; fg: string; border?: string; icon: ReactNode; label: string; onPress: () => void; flex?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flex: flex ? 1 : undefined, height: 52, borderRadius: 14, backgroundColor: bg, borderWidth: border ? 1 : 0, borderColor: border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.85 : 1 })}>
      {icon}
      <Txt size={16} weight="semibold" color={fg}>{label}</Txt>
    </Pressable>
  );
}

export default function Login() {
  const c = useColors();
  const session = useSession();
  const { data, syncing, setSettings } = useStore();
  const [email, setEmail] = useState('');
  // 소셜 로그인(카카오·애플·구글)은 Supabase에 키를 넣은 뒤 SOCIAL 을 true 로 바꿔요
  const [mode, setMode] = useState<'choose' | 'email' | 'signup'>(SOCIAL ? 'choose' : 'email');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (session) {
    if (syncing) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
    // 클라우드에 냉장고가 있으면 이어 쓰고, 없으면 냉장고 만들기로
    if (!data.fridges.length) return <Redirect href="/welcome" />;
    if (!data.settings.onboarded) setTimeout(() => setSettings({ onboarded: true }), 0);
    return <Redirect href="/" />;
  }

  const go = async (p: Provider) => {
    setError('');
    try {
      await signInWithProvider(p);
    } catch {
      setError('로그인하지 못했어요. 다시 시도해 주세요.');
    }
  };

  const submit = async () => {
    const e = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(e)) return setError('이메일 주소를 확인해 주세요');
    if (password.length < 6) return setError('비밀번호는 6자 이상이에요');
    setError('');
    try {
      if (mode === 'signup') await signUpWithEmail(e, password);
      else await signInWithEmail(e, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'confirm') setError('Supabase에서 이메일 확인(Confirm email)을 꺼야 바로 가입돼요');
      else if (/already registered/i.test(msg)) setError('이미 가입한 이메일이에요. 로그인해 주세요');
      else if (/invalid login/i.test(msg)) setError('이메일 또는 비밀번호가 맞지 않아요');
      else setError('잠시 뒤 다시 시도해 주세요');
    }
  };

  if (mode !== 'choose') {
    const signup = mode === 'signup';
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <TopBar max={FORM_MAX} left={<IconBtn icon={ChevronLeft} label="뒤로" onPress={() => (SOCIAL ? setMode('choose') : router.back())} />} title={signup ? '이메일로 가입' : '이메일로 로그인'} />
        <Screen max={FORM_MAX}>
          <Field label="이메일" value={email} onChangeText={(t) => { setEmail(t); setError(''); }} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="name@example.com" />
          <Field label="비밀번호" value={password} onChangeText={(t) => { setPassword(t); setError(''); }} secureTextEntry autoCapitalize="none" autoComplete={signup ? 'new-password' : 'current-password'} placeholder="6자 이상" onSubmitEditing={submit} />
          {error ? <Txt size={13} color={c.danger}>{error}</Txt> : null}
          <TextBtn label={signup ? '이미 가입했어요' : '처음이에요 · 가입하기'} onPress={() => { setMode(signup ? 'email' : 'signup'); setError(''); }} />
        </Screen>
        <BottomBar max={FORM_MAX}>
          <Button label={signup ? '가입하고 시작' : '로그인'} onPress={submit} />
        </BottomBar>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar max={FORM_MAX} left={<IconBtn icon={ChevronLeft} label="뒤로" onPress={() => router.back()} />} />
      <Screen max={FORM_MAX}>
        <Txt size={26} weight="bold" style={{ lineHeight: 34, marginTop: 8 }}>{'로그인하면\n폰과 PC가 연결돼요'}</Txt>
        {error ? <Txt size={13} color={c.danger}>{error}</Txt> : null}
      </Screen>
      <BottomBar max={FORM_MAX}>
        <Social bg="#FEE500" fg="#191919" icon={<KakaoMark />} label="카카오로 시작하기" onPress={() => go('kakao')} />
        <Social bg="#000000" fg="#FFFFFF" icon={<AppleMark />} label="Apple로 계속하기" onPress={() => go('apple')} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Social flex bg={c.bg} fg={c.ink} border={c.line} icon={<GoogleMark />} label="Google" onPress={() => go('google')} />
          <Social flex bg={c.bg} fg={c.ink} border={c.line} icon={<Mail size={18} color={c.ink} strokeWidth={1.75} />} label="이메일" onPress={() => setMode('email')} />
        </View>
        <Txt size={12} muted center style={{ marginTop: 4 }}>계속하면 이용약관과 개인정보 처리방침에 동의하게 돼요.</Txt>
      </BottomBar>
    </View>
  );
}
