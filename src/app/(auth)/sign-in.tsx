import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/constants/theme';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useSessionStore } from '@/store/useSessionStore';
import { isValidEmail, validatePasswordStrength } from '@/utils/authCrypto';

function makeResetChallenge() {
  const a = 3 + Math.floor(Math.random() * 6);
  const b = 2 + Math.floor(Math.random() * 7);
  return { a, b, answer: String(a * b) };
}

export default function SignInScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; info?: string; mode?: string }>();
  const insets = useSafeAreaInsets();
  const loginWithAccount = useSessionStore((s) => s.loginWithAccount);
  const loginAsGuest = useSessionStore((s) => s.loginAsGuest);
  const resetAccountPassword = useSessionStore((s) => s.resetAccountPassword);
  const lastLoginEmail = useSessionStore((s) => s.lastLoginEmail);
  const savedAccounts = useSessionStore((s) => s.savedAccounts);
  const isSupabaseEnabled = useSessionStore((s) => s.isSupabaseEnabled);
  const resetLibrary = useLibraryStore((s) => s.resetLibrary);

  const [loginMode, setLoginMode] = useState<'user' | 'admin'>(
    params.mode === 'admin' ? 'admin' : 'user'
  );
  const [email, setEmail] = useState(
    (typeof params.email === 'string' && params.email) || lastLoginEmail || ''
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [infoBanner, setInfoBanner] = useState<string | null>(
    typeof params.info === 'string' && params.info ? params.info : null
  );

  // Reset Password Modal state
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetChallenge, setResetChallenge] = useState(makeResetChallenge);
  const [resetAnswer, setResetAnswer] = useState('');
  const [resetNewPw, setResetNewPw] = useState('');
  const [resetConfirmPw, setResetConfirmPw] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSaving, setResetSaving] = useState(false);

  useEffect(() => {
    if (params.mode === 'admin') {
      setLoginMode('admin');
    } else if (params.mode === 'user') {
      setLoginMode('user');
    }
  }, [params.mode]);

  useEffect(() => {
    if (!email && lastLoginEmail && loginMode === 'user') {
      setEmail(lastLoginEmail);
    }
  }, [lastLoginEmail, email, loginMode]);

  const switchLoginMode = (nextMode: 'user' | 'admin') => {
    if (nextMode === loginMode) return;
    setLoginMode(nextMode);
    setErrorText(null);
    setErrorCode(null);
    setInfoBanner(null);
    setPassword('');
  };

  const handleLogin = async () => {
    if (submitting) return;
    setErrorText(null);
    setErrorCode(null);
    setInfoBanner(null);

    if (!isValidEmail(email)) {
      setErrorText('Masukkan alamat email yang valid (contoh: nama@email.com).');
      setErrorCode('INVALID_EMAIL');
      return;
    }
    if (!password) {
      setErrorText('Masukkan kata sandi akun Anda.');
      setErrorCode('WRONG_PASSWORD');
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginWithAccount(email, password, {
        expectedRole: loginMode,
      });
      if (!result.ok) {
        setErrorText(result.message);
        setErrorCode(result.code);
        return;
      }
      resetLibrary();
      setPassword('');
      if (result.role === 'admin' || loginMode === 'admin') {
        router.replace('/(admin)/dashboard' as Href);
      } else {
        router.replace('/profile-picker');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      resetLibrary();
      await loginAsGuest();
      router.replace('/profile-picker');
    } finally {
      setSubmitting(false);
    }
  };

  const openResetModal = () => {
    setResetEmail(email.trim());
    setResetChallenge(makeResetChallenge());
    setResetAnswer('');
    setResetNewPw('');
    setResetConfirmPw('');
    setResetError(null);
    setResetOpen(true);
  };

  const handleResetPassword = async () => {
    if (resetSaving) return;
    setResetError(null);

    if (!isValidEmail(resetEmail)) {
      setResetError('Masukkan alamat email akun yang terdaftar.');
      return;
    }
    if (resetAnswer.trim() !== resetChallenge.answer) {
      setResetError('Jawaban verifikasi orang tua belum tepat. Coba soal baru.');
      setResetChallenge(makeResetChallenge());
      setResetAnswer('');
      return;
    }

    if (!isSupabaseEnabled) {
      const pwCheck = validatePasswordStrength(resetNewPw);
      if (!pwCheck.valid) {
        setResetError(pwCheck.reason || 'Kata sandi baru belum memenuhi syarat.');
        return;
      }
      if (resetNewPw !== resetConfirmPw) {
        setResetError('Konfirmasi kata sandi baru tidak cocok.');
        return;
      }
    }

    setResetSaving(true);
    try {
      const res = await resetAccountPassword(
        resetEmail,
        isSupabaseEnabled ? undefined : resetNewPw
      );
      if (!res.ok) {
        setResetError(res.message);
        return;
      }
      setEmail(resetEmail.trim().toLowerCase());
      setPassword('');
      setResetOpen(false);
      setErrorText(null);
      setErrorCode(null);
      setInfoBanner(
        res.infoMessage ||
          'Kata sandi berhasil diperbarui. Silakan masuk menggunakan kata sandi baru Anda.'
      );
    } finally {
      setResetSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 24) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.replace('/onboarding')}
            hitSlop={10}
            style={styles.backBtn}
            accessibilityLabel="Kembali ke Onboarding"
          >
            <MaterialIcons name="arrow-back" size={20} color={COLORS.midnightBlue} />
          </Pressable>

          <View
            style={[
              styles.portalPill,
              loginMode === 'admin' && styles.portalPillAdmin,
            ]}
          >
            <MaterialIcons
              name={loginMode === 'admin' ? 'verified-user' : 'family-restroom'}
              size={15}
              color={loginMode === 'admin' ? COLORS.goldenAccent : COLORS.goldenYellow}
            />
            <Text
              style={[
                styles.portalText,
                loginMode === 'admin' && styles.portalTextAdmin,
              ]}
            >
              {loginMode === 'admin' ? 'Portal Admin • Supabase' : 'Portal Orang Tua'}
            </Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View
            style={[
              styles.owlCard,
              loginMode === 'admin' && styles.adminShieldCard,
            ]}
          >
            {loginMode === 'admin' ? (
              <MaterialIcons
                name="admin-panel-settings"
                size={52}
                color={COLORS.goldenAccent}
              />
            ) : (
              <Image
                source={require('../../../assets/images/signin_owl.png')}
                style={styles.owlImage}
                contentFit="cover"
              />
            )}
          </View>
          <Text style={styles.title}>
            {loginMode === 'admin' ? 'Masuk Panel Admin' : 'Masuk Akun Keluarga'}
          </Text>
          <Text style={styles.subtitle}>
            {loginMode === 'admin'
              ? 'Akses khusus akun Admin terdaftar untuk mengelola katalog cerita, halaman, ilustrasi, dan audio dongeng di Supabase.'
              : isSupabaseEnabled
              ? 'Masuk dengan Supabase Cloud agar profil anak, favorit, dan progres membaca tersinkron aman di semua perangkat.'
              : 'Simpan profil anak, favorit, dan progres membaca secara terpisah dan aman di perangkat ini.'}
          </Text>
        </View>

        {/* Role Switcher: User Keluarga vs Admin */}
        <View style={styles.roleSwitchBar}>
          <Pressable
            onPress={() => switchLoginMode('user')}
            accessibilityRole="button"
            accessibilityLabel="Masuk Keluarga"
            style={[
              styles.roleSwitchTab,
              loginMode === 'user' && styles.roleSwitchTabUserActive,
            ]}
          >
            <MaterialIcons
              name="family-restroom"
              size={16}
              color={loginMode === 'user' ? COLORS.white : COLORS.slateGray}
            />
            <Text
              style={[
                styles.roleSwitchText,
                loginMode === 'user' && styles.roleSwitchTextActive,
              ]}
            >
              Masuk Keluarga
            </Text>
          </Pressable>

          <Pressable
            onPress={() => switchLoginMode('admin')}
            accessibilityRole="button"
            accessibilityLabel="Masuk Admin"
            style={[
              styles.roleSwitchTab,
              loginMode === 'admin' && styles.roleSwitchTabAdminActive,
            ]}
          >
            <MaterialIcons
              name="admin-panel-settings"
              size={16}
              color={loginMode === 'admin' ? COLORS.goldenAccent : COLORS.slateGray}
            />
            <Text
              style={[
                styles.roleSwitchText,
                loginMode === 'admin' && styles.roleSwitchTextAdminActive,
              ]}
            >
              Masuk Admin
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.formCard,
            SHADOWS.card,
            loginMode === 'admin' && styles.formCardAdmin,
          ]}
        >
          {loginMode === 'user' && savedAccounts.length > 0 ? (
            <View style={styles.savedAccountsBlock}>
              <Text style={styles.savedAccountsLabel}>Akun tersimpan di perangkat:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.savedChipsRow}
              >
                {savedAccounts.map((acc) => {
                  const selected =
                    email.trim().toLowerCase() === acc.email.toLowerCase();
                  return (
                    <Pressable
                      key={acc.id}
                      onPress={() => {
                        setEmail(acc.email);
                        setErrorText(null);
                        setErrorCode(null);
                      }}
                      style={[
                        styles.savedChip,
                        selected && styles.savedChipActive,
                      ]}
                    >
                      <MaterialIcons
                        name="person"
                        size={14}
                        color={selected ? COLORS.white : COLORS.emeraldLeaf}
                      />
                      <Text
                        style={[
                          styles.savedChipText,
                          selected && styles.savedChipTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {acc.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {infoBanner ? (
            <View style={styles.infoBanner}>
              <MaterialIcons name="check-circle" size={18} color={COLORS.emeraldLeaf} />
              <Text style={styles.infoBannerText}>{infoBanner}</Text>
            </View>
          ) : null}

          {errorText ? (
            <View style={styles.errorBanner}>
              <MaterialIcons name="error-outline" size={18} color="#C0392B" />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.errorBannerText}>{errorText}</Text>
                {errorCode === 'ACCOUNT_NOT_FOUND' && loginMode === 'user' ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/(auth)/sign-up',
                        params: { email: email.trim() },
                      })
                    }
                    hitSlop={6}
                  >
                    <Text style={styles.errorActionLink}>
                      Daftar akun baru dengan email ini →
                    </Text>
                  </Pressable>
                ) : null}
                {errorCode === 'ROLE_MISMATCH' ? (
                  <Pressable
                    onPress={() =>
                      switchLoginMode(loginMode === 'admin' ? 'user' : 'admin')
                    }
                    hitSlop={6}
                  >
                    <Text style={styles.errorActionLink}>
                      {loginMode === 'admin'
                        ? 'Pindah ke Tab Masuk Keluarga →'
                        : 'Pindah ke Tab Masuk Admin →'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              {loginMode === 'admin' ? 'Email Admin' : 'Email Orang Tua'}
            </Text>
            <View
              style={[
                styles.inputBox,
                (errorCode === 'INVALID_EMAIL' || errorCode === 'ACCOUNT_NOT_FOUND') &&
                  styles.inputBoxError,
              ]}
            >
              <MaterialIcons name="mail" size={20} color={COLORS.slateGray} />
              <TextInput
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  if (errorText) {
                    setErrorText(null);
                    setErrorCode(null);
                  }
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder={
                  loginMode === 'admin'
                    ? 'contoh: admin.dongengnusantara@gmail.com'
                    : 'contoh: bunda@keluarga.id'
                }
                placeholderTextColor={COLORS.slateGrayLight}
                style={styles.input}
                returnKeyType="next"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Kata Sandi</Text>
              <Pressable onPress={openResetModal} hitSlop={8}>
                <Text style={styles.forgotLink}>Lupa Kata Sandi?</Text>
              </Pressable>
            </View>
            <View
              style={[
                styles.inputBox,
                errorCode === 'WRONG_PASSWORD' && styles.inputBoxError,
              ]}
            >
              <MaterialIcons name="lock" size={20} color={COLORS.slateGray} />
              <TextInput
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  if (errorText) {
                    setErrorText(null);
                    setErrorCode(null);
                  }
                }}
                secureTextEntry={!showPassword}
                placeholder={
                  loginMode === 'admin'
                    ? 'Masukkan kata sandi Admin'
                    : 'Masukkan kata sandi akun'
                }
                placeholderTextColor={COLORS.slateGrayLight}
                style={styles.input}
                onSubmitEditing={handleLogin}
                returnKeyType="done"
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={10}
                accessibilityLabel={showPassword ? 'Sembunyikan Sandi' : 'Lihat Sandi'}
              >
                <MaterialIcons
                  name={showPassword ? 'visibility-off' : 'visibility'}
                  size={20}
                  color={COLORS.slateGray}
                />
              </Pressable>
            </View>
          </View>

          <ButtonPrimary
            label={
              submitting
                ? loginMode === 'admin'
                  ? 'Memverifikasi Role Admin...'
                  : 'Memeriksa Akun...'
                : loginMode === 'admin'
                ? 'Masuk ke Panel Admin'
                : 'Masuk'
            }
            onPress={handleLogin}
            disabled={submitting}
            trailingIconName={loginMode === 'admin' ? 'verified-user' : 'arrow-forward'}
            style={{ marginTop: 4 }}
          />
        </View>

        {loginMode === 'user' ? (
          <View style={styles.footer}>
            <View style={styles.signupRow}>
              <Text style={styles.signupPrompt}>Belum punya akun keluarga? </Text>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/(auth)/sign-up',
                    params: email.trim() ? { email: email.trim() } : {},
                  })
                }
                hitSlop={8}
              >
                <Text style={styles.signupLink}>Daftar Sekarang</Text>
              </Pressable>
            </View>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>atau</Text>
              <View style={styles.dividerLine} />
            </View>

            <Pressable onPress={handleGuest} style={styles.guestBtn} hitSlop={8}>
              <MaterialIcons name="explore" size={16} color={COLORS.sunsetOrange} />
              <Text style={styles.guestText}>Lanjut sebagai Tamu (Tanpa Akun)</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.footer}>
            <View style={styles.adminNoticePill}>
              <MaterialIcons name="shield" size={15} color={COLORS.midnightBlue} />
              <Text style={styles.adminNoticeText}>
                Halaman Admin & User dipisah oleh Middleware Role Guard.
              </Text>
            </View>
            <Pressable
              onPress={() => switchLoginMode('user')}
              style={styles.guestBtn}
              hitSlop={8}
            >
              <MaterialIcons name="family-restroom" size={16} color={COLORS.midnightBlue} />
              <Text style={styles.guestText}>Kembali ke Login Keluarga (User)</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Reset Password Modal */}
      <Modal
        visible={resetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setResetOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Atur Ulang Kata Sandi</Text>
              <Pressable
                onPress={() => setResetOpen(false)}
                hitSlop={10}
                style={styles.modalCloseBtn}
              >
                <MaterialIcons name="close" size={20} color={COLORS.midnightBlue} />
              </Pressable>
            </View>

            <Text style={styles.modalDesc}>
              {isSupabaseEnabled
                ? 'Masukkan email akun keluarga Anda dan jawab verifikasi orang tua untuk menerima tautan atur ulang kata sandi via Supabase.'
                : 'Masukkan email akun keluarga yang tersimpan di perangkat ini dan jawab verifikasi orang tua.'}
            </Text>

            {resetError ? (
              <View style={styles.errorBanner}>
                <MaterialIcons name="error-outline" size={16} color="#C0392B" />
                <Text style={styles.errorBannerText}>{resetError}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email Terdaftar</Text>
              <View style={styles.inputBox}>
                <MaterialIcons name="mail" size={18} color={COLORS.slateGray} />
                <TextInput
                  value={resetEmail}
                  onChangeText={setResetEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="nama@email.com"
                  placeholderTextColor={COLORS.slateGrayLight}
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Verifikasi Orang Tua: Berapa {resetChallenge.a} × {resetChallenge.b}?
              </Text>
              <View style={styles.inputBox}>
                <MaterialIcons name="calculate" size={18} color={COLORS.slateGray} />
                <TextInput
                  value={resetAnswer}
                  onChangeText={setResetAnswer}
                  keyboardType="number-pad"
                  maxLength={3}
                  placeholder="Tulis hasil perkalian"
                  placeholderTextColor={COLORS.slateGrayLight}
                  style={styles.input}
                />
              </View>
            </View>

            {!isSupabaseEnabled ? (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Kata Sandi Baru</Text>
                  <View style={styles.inputBox}>
                    <MaterialIcons name="lock-reset" size={18} color={COLORS.slateGray} />
                    <TextInput
                      value={resetNewPw}
                      onChangeText={setResetNewPw}
                      secureTextEntry
                      placeholder="Min. 8 karakter (huruf & angka)"
                      placeholderTextColor={COLORS.slateGrayLight}
                      style={styles.input}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Konfirmasi Kata Sandi Baru</Text>
                  <View style={styles.inputBox}>
                    <MaterialIcons name="lock-outline" size={18} color={COLORS.slateGray} />
                    <TextInput
                      value={resetConfirmPw}
                      onChangeText={setResetConfirmPw}
                      secureTextEntry
                      placeholder="Ulangi kata sandi baru"
                      placeholderTextColor={COLORS.slateGrayLight}
                      style={styles.input}
                    />
                  </View>
                </View>
              </>
            ) : null}

            <ButtonPrimary
              label={
                resetSaving
                  ? 'Mengirim...'
                  : isSupabaseEnabled
                  ? 'Kirim Tautan Reset ke Email'
                  : 'Simpan Kata Sandi Baru'
              }
              onPress={handleResetPassword}
              disabled={resetSaving}
              style={{ marginTop: 4 }}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.warmCream,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  portalPillAdmin: {
    backgroundColor: COLORS.midnightBlue,
    borderColor: COLORS.midnightBlue,
  },
  portalText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  portalTextAdmin: {
    color: COLORS.goldenAccent,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
  },
  owlCard: {
    width: 108,
    height: 100,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 4,
  },
  adminShieldCard: {
    backgroundColor: COLORS.midnightBlue,
    borderColor: COLORS.goldenAccent,
    borderWidth: 2,
  },
  roleSwitchBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.full,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    gap: 4,
  },
  roleSwitchTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
  },
  roleSwitchTabUserActive: {
    backgroundColor: COLORS.sunsetOrange,
  },
  roleSwitchTabAdminActive: {
    backgroundColor: COLORS.midnightBlue,
  },
  roleSwitchText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.slateGray,
  },
  roleSwitchTextActive: {
    color: COLORS.white,
  },
  roleSwitchTextAdminActive: {
    color: COLORS.goldenAccent,
  },
  formCardAdmin: {
    borderColor: 'rgba(30, 34, 70, 0.25)',
    borderWidth: 1.5,
  },
  adminNoticePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EEF1FA',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  adminNoticeText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.midnightBlue,
  },
  owlImage: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    color: COLORS.midnightBlue,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.slateGray,
    textAlign: 'center',
    maxWidth: 310,
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    gap: 14,
  },
  savedAccountsBlock: {
    gap: 6,
  },
  savedAccountsLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.slateGray,
  },
  savedChipsRow: {
    gap: 8,
  },
  savedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.emeraldLeafLight,
    borderWidth: 1,
    borderColor: 'rgba(27, 142, 131, 0.35)',
    maxWidth: 180,
  },
  savedChipActive: {
    backgroundColor: COLORS.emeraldLeaf,
    borderColor: COLORS.emeraldLeaf,
  },
  savedChipText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  savedChipTextActive: {
    color: COLORS.white,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.emeraldLeafLight,
    borderWidth: 1,
    borderColor: 'rgba(27, 142, 131, 0.35)',
    borderRadius: RADIUS.md,
    padding: 12,
  },
  infoBannerText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.midnightBlue,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FDEDEC',
    borderWidth: 1,
    borderColor: '#F5B7B1',
    borderRadius: RADIUS.md,
    padding: 12,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    lineHeight: 18,
    color: '#922B21',
  },
  errorActionLink: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.sunsetOrange,
    textDecorationLine: 'underline',
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  forgotLink: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.lightSecondary,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  inputBoxError: {
    borderColor: '#E74C3C',
    backgroundColor: '#FFF9F8',
  },
  input: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.midnightBlue,
    paddingVertical: 2,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.borderSoft,
  },
  dividerText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.slateGray,
  },
  footer: {
    alignItems: 'center',
    gap: 10,
  },
  signupRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signupPrompt: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.slateGray,
  },
  signupLink: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.lightSecondary,
  },
  guestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  guestText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 34, 70, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 370,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: COLORS.midnightBlue,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDesc: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.slateGray,
  },
});
