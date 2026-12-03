import { useFonts } from 'expo-font';
import { Redirect, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BasketProvider } from '@/lib/basket';
import { StoreProvider, useStore } from '@/lib/store';
import '@/lib/theme';
import { useColors } from '@/ui/kit';
import { ToastProvider } from '@/ui/parts';

SplashScreen.preventAutoHideAsync().catch(() => {});

// 웹은 global.css 의 woff2 를 쓰고, 앱은 otf 를 불러와요.
const nativeFonts: Record<string, number> =
  Platform.OS === 'web'
    ? {}
    : {
        'Pretendard-Regular': require('../../assets/fonts/Pretendard-Regular.otf'),
        'Pretendard-Medium': require('../../assets/fonts/Pretendard-Medium.otf'),
        'Pretendard-SemiBold': require('../../assets/fonts/Pretendard-SemiBold.otf'),
        'Pretendard-Bold': require('../../assets/fonts/Pretendard-Bold.otf'),
      };

export default function RootLayout() {
  const [loaded] = useFonts(nativeFonts);
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <BasketProvider>{loaded ? <App /> : null}</BasketProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

// 처음 실행(onboarded 전)에도 열 수 있는 화면. 처음 설정 단계에서 여는 화면이 생기면 여기에 추가해요.
const ONBOARD = ['/welcome', '/login'];

function App() {
  const { ready, data } = useStore();
  const c = useColors();
  const path = usePathname();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  const needsOnboarding = !data.settings.onboarded && !ONBOARD.includes(path);

  return (
    <ToastProvider>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'slide_from_right' }}>
          <Stack.Screen name="(tabs)" />
          {/* 입력 화면: 아래에서 올라오는 전체 화면 */}
          <Stack.Screen name="add" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="cook" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="pick" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
        {needsOnboarding ? <Redirect href="/welcome" /> : null}
      </View>
    </ToastProvider>
  );
}
