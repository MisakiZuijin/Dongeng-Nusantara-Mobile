import { type Href, useRouter } from 'expo-router';
import { Drawer } from 'expo-router/drawer';
import React, { useEffect } from 'react';
import { CustomDrawerContent } from '@/components/CustomDrawerContent';
import { useSessionStore } from '@/store/useSessionStore';

export default function DrawerLayout() {
  const router = useRouter();
  const isBooted = useSessionStore((s) => s.isBooted);
  const sessionMode = useSessionStore((s) => s.sessionMode);
  const userRole = useSessionStore((s) => s.userRole);
  const activeProfile = useSessionStore((s) => s.activeProfile);

  useEffect(() => {
    if (!isBooted) return;
    if (sessionMode === 'none' || !userRole) {
      router.replace('/(auth)/sign-in');
    } else if (userRole === 'admin') {
      router.replace('/(admin)/dashboard' as Href);
    } else if (!activeProfile) {
      router.replace('/profile-picker');
    }
  }, [isBooted, sessionMode, userRole, activeProfile, router]);

  return (
    <Drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerPosition: 'right',
        drawerStyle: { width: 292 },
      }}
    >
      <Drawer.Screen name="home" options={{ title: 'Beranda Dongeng' }} />
      <Drawer.Screen name="bookshelf" options={{ title: 'Koleksi Rak Buku' }} />
      <Drawer.Screen name="bedtime-audio" options={{ title: 'Audio Tidur Nyenyak' }} />
      <Drawer.Screen name="favorites" options={{ title: 'Cerita Favorit' }} />
      <Drawer.Screen name="parent-settings" options={{ title: 'Pengaturan Orang Tua' }} />
    </Drawer>
  );
}
