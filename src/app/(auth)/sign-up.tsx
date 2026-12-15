import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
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
import type { AgeBracket } from '@/types/models';
import { isValidEmail, validatePasswordStrength } from '@/utils/authCrypto';

const BRACKETS: { key: AgeBracket; label: string }[] = [
  { key: '3-5', label: '3–5 Thn' },
  { key: '6-8', label: '6–8 Thn' },
  { key: '9-12', label: '9–12 Thn' },
];

export default function SignUpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const insets = useSafeAreaInsets();
  const registerFamily = useSessionStore((s) => s.registerFamily);
  const resetLibrary = useLibraryStore((s) => s.resetLibrary);

  const [parentName, setParentName] = useState('');
  const [email, setEmail] = useState(typeof params.email === 'string' ? params.email : '');
  const [childName, setChildName] = useState('');
  const [ageBracket, setAgeBracket] = useState<AgeBracket>('6-8');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const hasMinLen = password.length >= 8;
  const hasLetterAndDigit = /[A-Za-z]/.test(password) && /\d/.test(password);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  const handleSubmit = async () => {
    if (submitting) return;
    setErrorText(null);
    setErrorCode(null);

    if (parentName.trim().length < 2) {
      setErrorText('Masukkan nama lengkap orang tua (minimal 2 huruf).');
      setErrorCode('INVALID_NAME');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorText('Masukkan alamat email yang valid (contoh: bunda@keluarga.id).');
      setErrorCode('INVALID_EMAIL');
      return;
    }
    if (childName.trim().length < 2) {
      setErrorText('Masukkan nama panggilan anak pertama (minimal 2 huruf).');
      setErrorCode('INVALID_CHILD');
      return;
    }
    const pwCheck = validatePasswordStrength(password);
    if (!pwCheck.valid) {
      setErrorText(pwCheck.reason || 'Kata sandi belum memenuhi syarat.');
      setErrorCode('WEAK_PASSWORD');
      return;
    }
    if (password !== confirmPassword) {
      setErrorText('Konfirmasi kata sandi tidak sama dengan kata sandi di atas.');
      setErrorCode('CONFIRM_MISMATCH');
      return;
    }
    if (!agreed) {
      setErrorText('Centang persetujuan Ketentuan Layanan & Privasi Anak terlebih dahulu.');
      setErrorCode('TERMS');
      return;
    }

    setSubmitting(true);
    try {
      const result = await registerFamily({
        parentName,
        email,
        password,
        childName,
        ageBracket,
        avatarKey: ageBracket === '3-5' ? 'kancil' : 'cendrawasih',
      });
      if (!result.ok) {
        setErrorText(result.message);
        setErrorCode(result.code);
        return;
      }
      if (result.needsEmailConfirmation) {
        router.replace({
          pathname: '/(auth)/sign-in',
          params: {
            email: email.trim().toLowerCase(),
            info:
              result.infoMessage ||
              'Akun berhasil dibuat! Cek email untuk konfirmasi lalu masuk kembali.',
          },
        });
        return;
      }
      resetLibrary();
      router.replace('/profile-picker');
    } finally {
      setSubmitting(false);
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
          { paddingTop: Math.max(insets.top, 16) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topSection}>
          <View style={styles.navRow}>
            <Pressable
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/(auth)/sign-in')
              }
              hitSlop={10}
              style={styles.backBtn}
              accessibilityLabel="Kembali ke Sign In"
            >
              <MaterialIcons name="arrow-back" size={20} color={COLORS.midnightBlue} />
            </Pressable>

            <View style={styles.badge}>
              <MaterialIcons name="child-care" size={15} color={COLORS.emeraldLeaf} />
              <Text style={styles.badgeText}>Akun Keluarga Baru</Text>
            </View>
          </View>

          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <MaterialIcons name="auto-stories" size={26} color={COLORS.sunsetOrange} />
            </View>
            <Text style={styles.title}>Daftar Akun Keluarga</Text>
            <Text style={styles.subtitle}>
              Buat akun orang tua agar profil anak, streak membaca, dan dongeng favorit tersimpan rapi.
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.sheet,
            SHADOWS.sheet,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
        >
          {errorText ? (
            <View style={styles.errorBanner}>
              <MaterialIcons name="error-outline" size={18} color="#C0392B" />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.errorBannerText}>{errorText}</Text>
                {errorCode === 'EMAIL_EXISTS' ? (
                  <Pressable
                    onPress={() => router.replace('/(auth)/sign-in')}
                    hitSlop={6}
                  >
                    <Text style={styles.errorActionLink}>
                      Masuk dengan akun yang sudah ada →
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nama Lengkap Orang Tua</Text>
            <View
              style={[
                styles.inputBox,
                errorCode === 'INVALID_NAME' && styles.inputBoxError,
              ]}
            >
              <MaterialIcons name="person" size={20} color={COLORS.slateGray} />
              <TextInput
                value={parentName}
                onChangeText={(t) => {
                  setParentName(t);
                  if (errorText) setErrorText(null);
                }}
                placeholder="Contoh: Bunda Anita / Ayah Budi"
                placeholderTextColor={COLORS.slateGrayLight}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Alamat Email</Text>
            <View
              style={[
                styles.inputBox,
                (errorCode === 'INVALID_EMAIL' || errorCode === 'EMAIL_EXISTS') &&
                  styles.inputBoxError,
              ]}
            >
              <MaterialIcons name="mail" size={20} color={COLORS.slateGray} />
              <TextInput
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  if (errorText) setErrorText(null);
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="contoh: bunda@keluarga.id"
                placeholderTextColor={COLORS.slateGrayLight}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nama Panggilan Anak Pertama</Text>
            <View
              style={[
                styles.inputBox,
                errorCode === 'INVALID_CHILD' && styles.inputBoxError,
              ]}
            >
              <MaterialIcons name="face" size={20} color={COLORS.slateGray} />
              <TextInput
                value={childName}
                onChangeText={(t) => {
                  setChildName(t);
                  if (errorText) setErrorText(null);
                }}
                placeholder="Contoh: Arka / Nara"
                placeholderTextColor={COLORS.slateGrayLight}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Rentang Usia Buah Hati</Text>
            <View style={styles.bracketRow}>
              {BRACKETS.map((item) => {
                const active = ageBracket === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setAgeBracket(item.key)}
                    style={[styles.bracketBtn, active && styles.bracketBtnActive]}
                  >
                    <Text
                      style={[
                        styles.bracketText,
                        active && styles.bracketTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Buat Kata Sandi</Text>
            <View
              style={[
                styles.inputBox,
                errorCode === 'WEAK_PASSWORD' && styles.inputBoxError,
              ]}
            >
              <MaterialIcons name="lock" size={20} color={COLORS.slateGray} />
              <TextInput
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  if (errorText) setErrorText(null);
                }}
                secureTextEntry={!showPassword}
                placeholder="Minimal 8 karakter (huruf & angka)"
                placeholderTextColor={COLORS.slateGrayLight}
                style={styles.input}
              />
              <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={10}>
                <MaterialIcons
                  name={showPassword ? 'visibility-off' : 'visibility'}
                  size={20}
                  color={COLORS.slateGray}
                />
              </Pressable>
            </View>
            <View style={styles.ruleRow}>
              <Text style={[styles.ruleText, hasMinLen && styles.ruleTextOk]}>
                {hasMinLen ? '✓' : '•'} Min. 8 karakter
              </Text>
              <Text style={[styles.ruleText, hasLetterAndDigit && styles.ruleTextOk]}>
                {hasLetterAndDigit ? '✓' : '•'} Kombinasi huruf & angka
              </Text>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Konfirmasi Kata Sandi</Text>
            <View
              style={[
                styles.inputBox,
                errorCode === 'CONFIRM_MISMATCH' && styles.inputBoxError,
              ]}
            >
              <MaterialIcons name="lock-outline" size={20} color={COLORS.slateGray} />
              <TextInput
                value={confirmPassword}
                onChangeText={(t) => {
                  setConfirmPassword(t);
                  if (errorText) setErrorText(null);
                }}
                secureTextEntry={!showPassword}
                placeholder="Ulangi kata sandi"
                placeholderTextColor={COLORS.slateGrayLight}
                style={styles.input}
                onSubmitEditing={handleSubmit}
              />
              {passwordsMatch ? (
                <MaterialIcons name="check-circle" size={18} color={COLORS.emeraldLeaf} />
              ) : null}
            </View>
          </View>

          <Pressable
            onPress={() => {
              setAgreed((v) => !v);
              if (errorCode === 'TERMS') setErrorText(null);
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed }}
            style={styles.termsRow}
          >
            <MaterialIcons
              name={agreed ? 'check-box' : 'check-box-outline-blank'}
              size={22}
              color={agreed ? COLORS.sunsetOrange : COLORS.slateGray}
            />
            <Text style={styles.termsText}>
              Saya menyetujui Ketentuan Layanan Dongeng Nusantara dan Perlindungan Privasi Anak.
            </Text>
          </Pressable>

          <ButtonPrimary
            label={submitting ? 'Membuat Akun...' : 'Daftar & Mulai Membaca'}
            onPress={handleSubmit}
            disabled={submitting}
            trailingIconName="arrow-forward"
          />

          <View style={styles.loginRow}>
            <Text style={styles.loginPrompt}>Sudah punya akun? </Text>
            <Pressable onPress={() => router.replace('/(auth)/sign-in')} hitSlop={8}>
              <Text style={styles.loginLink}>Masuk di sini</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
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
    justifyContent: 'space-between',
    gap: 12,
  },
  topSection: {
    paddingHorizontal: 24,
    gap: 12,
  },
  navRow: {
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
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.emeraldLeafLight,
    borderWidth: 1,
    borderColor: 'rgba(27, 142, 131, 0.3)',
  },
  badgeText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  hero: {
    alignItems: 'center',
    gap: 4,
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255, 122, 69, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    color: COLORS.midnightBlue,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.slateGray,
    textAlign: 'center',
    maxWidth: 310,
  },
  sheet: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: 1,
    borderColor: COLORS.borderSoft,
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 13,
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
  label: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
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
  ruleRow: {
    flexDirection: 'row',
    gap: 14,
    paddingHorizontal: 2,
  },
  ruleText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.slateGray,
  },
  ruleTextOk: {
    color: COLORS.emeraldLeaf,
  },
  bracketRow: {
    flexDirection: 'row',
    gap: 8,
  },
  bracketBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    alignItems: 'center',
  },
  bracketBtnActive: {
    backgroundColor: 'rgba(255, 122, 69, 0.15)',
    borderColor: COLORS.sunsetOrange,
    borderWidth: 2,
  },
  bracketText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  bracketTextActive: {
    fontFamily: FONTS.bold,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingTop: 2,
  },
  termsText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.slateGray,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginPrompt: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.slateGray,
  },
  loginLink: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.midnightBlue,
  },
});
