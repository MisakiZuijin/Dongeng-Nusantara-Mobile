import { type Href, Redirect, Stack } from 'expo-router';
import React from 'react';
import { useSessionStore } from '@/store/useSessionStore';

/**
 * Layout khusus Role Admin (`/(admin)/*`).
 * Dilindungi middleware ganda: Stack.Protected di RootLayout + guard langsung di layout ini.
 */
export default function AdminLayout() {
  const isBooted = useSessionStore((s) => s.isBooted);
  const userRole = useSessionStore((s) => s.userRole);
  const activeProfile = useSessionStore((s) => s.activeProfile);

  if (!isBooted) return null;

  if (!userRole) {
    return <Redirect href={'/(auth)/sign-in?mode=admin' as Href} />;
  }

  if (userRole !== 'admin') {
    return (
      <Redirect
        href={(activeProfile ? '/(drawer)/home' : '/profile-picker') as Href}
      />
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
    </Stack>
  );
}
