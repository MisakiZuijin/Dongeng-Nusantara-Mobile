import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AudioController } from '@/components/AudioController';
import { useAudioStore } from '@/store/useAudioStore';
import { useSessionStore } from '@/store/useSessionStore';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const hydrate = useSessionStore((s) => s.hydrate);
  const isBooted = useSessionStore((s) => s.isBooted);
  const loadTracks = useAudioStore((s) => s.loadTracks);

  useEffect(() => {
    (async () => {
      await hydrate();
      await loadTracks();
    })();
  }, [hydrate, loadTracks]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const styleId = 'dn-web-pressable-fix';
    if (document.getElementById(styleId)) return;
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      [tabindex="0"], [role="button"], [role="checkbox"] {
        user-select: none;
        -webkit-user-select: none;
      }
      [tabindex="0"] *, [role="button"] *, [role="checkbox"] * {
        user-select: none;
        -webkit-user-select: none;
      }
      input, textarea {
        user-select: text !important;
        -webkit-user-select: text !important;
      }
    `;
    document.head.appendChild(style);
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && isBooted) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, isBooted]);

  if ((!fontsLoaded && !fontError) || !isBooted) {
    return null;
  }

  const appTree = (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <AudioController />
        <Stack screenOptions={{ headerShown: false }} />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );

  if (Platform.OS === 'web') {
    return (
      <View style={{ flex: 1, backgroundColor: '#12152E', alignItems: 'center' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 430, overflow: 'hidden' }}>
          {appTree}
        </View>
      </View>
    );
  }

  return appTree;
}
