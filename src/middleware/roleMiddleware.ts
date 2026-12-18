import { type Href, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { useSessionStore } from '@/store/useSessionStore';
import type { UserRole } from '@/types/models';

export interface RoleMiddlewareContext {
  isBooted: boolean;
  userRole: UserRole;
  hasActiveProfile: boolean;
}

export type RoleMiddlewareDecision =
  | { allow: true }
  | { allow: false; redirectTo: Href; reason: string };

/**
 * Middleware terpusat untuk memisahkan akses halaman antara Role Admin dan Role User/Tamu.
 *
 * Aturan akses:
 * - Guest / Unauthenticated (`userRole === null`): hanya boleh ke `index`, `onboarding`, `(auth)/*`.
 *   Percobaan membuka `(admin)/*` diarahkan ke halaman login mode Admin.
 * - Role Admin (`userRole === 'admin'`): dipisahkan ketat ke `(admin)/*` (plus `reader/[id]` untuk Uji Baca).
 *   Percobaan membuka `(drawer)/*`, `profile-picker`, `story/*`, atau `(auth)/*` diarahkan ke `/(admin)/dashboard`.
 * - Role User / Tamu (`userRole === 'user' | 'guest'`): hanya boleh ke area User (`(drawer)/*`, `profile-picker`, `story/*`, `reader/*`).
 *   Percobaan membuka `(admin)/*` diblokir dan diarahkan ke `/(drawer)/home` (atau `/profile-picker`).
 */
export function evaluateRoleMiddleware(
  ctx: RoleMiddlewareContext,
  segments: readonly string[]
): RoleMiddlewareDecision {
  if (!ctx.isBooted) {
    return { allow: true };
  }

  const rootSegment = segments[0] ?? '';

  // Biarkan splash screen (`index`) menjalankan animasi & pengalihan awal
  if (!rootSegment || rootSegment === 'index') {
    return { allow: true };
  }

  const isAuthRoute = rootSegment === '(auth)';
  const isOnboardingRoute = rootSegment === 'onboarding';
  const isAdminRoute = rootSegment === '(admin)' || rootSegment === 'dashboard';
  const isUserOnlyRoute =
    rootSegment === '(drawer)' ||
    rootSegment === 'profile-picker' ||
    rootSegment === 'story';
  const isSharedReaderRoute = rootSegment === 'reader';

  // 1. Belum login
  if (!ctx.userRole) {
    if (isAdminRoute) {
      return {
        allow: false,
        redirectTo: '/(auth)/sign-in?mode=admin' as Href,
        reason: 'AUTH_REQUIRED_ADMIN',
      };
    }
    if (isUserOnlyRoute || isSharedReaderRoute) {
      return {
        allow: false,
        redirectTo: '/(auth)/sign-in' as Href,
        reason: 'AUTH_REQUIRED_USER',
      };
    }
    return { allow: true };
  }

  // 2. Role Admin — dikunci khusus di ruang Admin (+ Uji Baca di Reader)
  if (ctx.userRole === 'admin') {
    if (isAdminRoute || isSharedReaderRoute) {
      return { allow: true };
    }
    return {
      allow: false,
      redirectTo: '/(admin)/dashboard' as Href,
      reason: 'ADMIN_SEPARATED_WORKSPACE',
    };
  }

  // 3. Role User / Tamu — diblokir dari ruang Admin
  if (isAdminRoute) {
    return {
      allow: false,
      redirectTo: (ctx.hasActiveProfile
        ? '/(drawer)/home'
        : '/profile-picker') as Href,
      reason: 'ADMIN_FORBIDDEN_FOR_USER',
    };
  }

  if (isAuthRoute || isOnboardingRoute) {
    return {
      allow: false,
      redirectTo: (ctx.hasActiveProfile
        ? '/(drawer)/home'
        : '/profile-picker') as Href,
      reason: 'ALREADY_AUTHENTICATED_USER',
    };
  }

  if (rootSegment === '(drawer)' && !ctx.hasActiveProfile) {
    return {
      allow: false,
      redirectTo: '/profile-picker' as Href,
      reason: 'PROFILE_REQUIRED',
    };
  }

  return { allow: true };
}

/**
 * Hook middleware yang dipasang di RootLayout (`src/app/_layout.tsx`) agar setiap
 * perpindahan rute pada Web maupun APK Android selalu diperiksa berdasarkan role.
 */
export function useRoleMiddleware(): void {
  const router = useRouter();
  const segments = useSegments();
  const isBooted = useSessionStore((s) => s.isBooted);
  const userRole = useSessionStore((s) => s.userRole);
  const hasActiveProfile = useSessionStore((s) => Boolean(s.activeProfile));

  useEffect(() => {
    const decision = evaluateRoleMiddleware(
      { isBooted, userRole, hasActiveProfile },
      segments
    );
    if (!decision.allow) {
      router.replace(decision.redirectTo);
    }
  }, [isBooted, userRole, hasActiveProfile, segments, router]);
}
