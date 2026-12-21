import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { type Href, useNavigation, useRouter } from 'expo-router';
import type { DrawerNavigationProp } from 'expo-router/drawer';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddProfileModal } from '@/components/AddProfileModal';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { ProfileAvatar } from '@/components/StoryArtwork';
import { COLORS, FONTS, RADIUS } from '@/constants/theme';
import { getReadingSummaryByAccount } from '@/db/database';
import { GUEST_ACCOUNT_ID } from '@/db/seedData';
import { useAudioStore } from '@/store/useAudioStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useSessionStore } from '@/store/useSessionStore';
import type { ChildProfile, ProfileReadingSummary } from '@/types/models';
import { isValidEmail, validatePasswordStrength } from '@/utils/authCrypto';

type ConfirmAction =
  | { type: 'delete-profile'; profile: ChildProfile }
  | { type: 'reset-progress'; profile: ChildProfile }
  | { type: 'logout' };

export default function ParentSettingsScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<Record<string, undefined>>>();
  const insets = useSafeAreaInsets();

  const profiles = useSessionStore((s) => s.profiles);
  const activeProfile = useSessionStore((s) => s.activeProfile);
  const activeAccountId = useSessionStore((s) => s.activeAccountId);
  const parentName = useSessionStore((s) => s.parentName);
  const parentEmail = useSessionStore((s) => s.parentEmail);
  const parentPin = useSessionStore((s) => s.parentPin);
  const sessionMode = useSessionStore((s) => s.sessionMode);
  const isAdmin = useSessionStore((s) => s.isAdmin);
  const isSupabaseEnabled = useSessionStore((s) => s.isSupabaseEnabled);
  const cloudSyncStatus = useSessionStore((s) => s.cloudSyncStatus);
  const lastSyncedAt = useSessionStore((s) => s.lastSyncedAt);
  const syncNow = useSessionStore((s) => s.syncNow);
  const addChildProfile = useSessionStore((s) => s.addChildProfile);
  const editChildProfile = useSessionStore((s) => s.editChildProfile);
  const deleteChildProfile = useSessionStore((s) => s.deleteChildProfile);
  const resetChildProgress = useSessionStore((s) => s.resetChildProgress);
  const selectProfile = useSessionStore((s) => s.selectProfile);
  const setParentPin = useSessionStore((s) => s.setParentPin);
  const updateParentName = useSessionStore((s) => s.updateParentName);
  const changePassword = useSessionStore((s) => s.changePassword);
  const registerFamily = useSessionStore((s) => s.registerFamily);
  const deleteCurrentAccount = useSessionStore((s) => s.deleteCurrentAccount);
  const logout = useSessionStore((s) => s.logout);

  const stories = useLibraryStore((s) => s.stories);
  const loadStories = useLibraryStore((s) => s.loadStories);
  const toggleOffline = useLibraryStore((s) => s.toggleOffline);
  const resetLibrary = useLibraryStore((s) => s.resetLibrary);
  const stopAudio = useAudioStore((s) => s.stopAudio);

  const [pinInput, setPinInput] = useState(parentPin ?? '');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ChildProfile | null>(null);
  const [summaries, setSummaries] = useState<Record<string, ProfileReadingSummary>>({});
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  // Account editing states
  const [editNameOpen, setEditNameOpen] = useState(false);
  const [newParentName, setNewParentName] = useState(parentName);
  const [changePwOpen, setChangePwOpen] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmNewPw, setConfirmNewPw] = useState('');

  // Guest -> Family Account upgrade modal
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upName, setUpName] = useState('');
  const [upEmail, setUpEmail] = useState('');
  const [upPw, setUpPw] = useState('');
  const [upConfirmPw, setUpConfirmPw] = useState('');
  const [upError, setUpError] = useState<string | null>(null);
  const [upSaving, setUpSaving] = useState(false);

  // Privacy Policy & Permanent Account Deletion modals (Google Play compliance)
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(null);

  const showBanner = useCallback((type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
  }, []);

  const refreshSummaries = useCallback(async () => {
    const scope = activeAccountId || GUEST_ACCOUNT_ID;
    const data = await getReadingSummaryByAccount(scope);
    setSummaries(data);
  }, [activeAccountId]);

  useEffect(() => {
    setPinInput(parentPin ?? '');
  }, [parentPin]);

  useEffect(() => {
    setNewParentName(parentName);
  }, [parentName]);

  useEffect(() => {
    if (activeProfile?.id) {
      void loadStories(activeProfile.id);
    } else if (profiles[0]?.id) {
      void loadStories(profiles[0].id);
    }
  }, [activeProfile?.id, profiles, loadStories]);

  useEffect(() => {
    void refreshSummaries();
  }, [refreshSummaries, profiles, stories]);

  const handleSavePin = async () => {
    const clean = pinInput.trim();
    if (clean.length === 0) {
      await setParentPin(null);
      showBanner('success', 'PIN dihapus. Verifikasi orang tua kembali memakai soal perkalian.');
      return;
    }
    if (!/^\d{4}$/.test(clean)) {
      showBanner('error', 'Masukkan tepat 4 digit angka untuk PIN Orang Tua.');
      return;
    }
    await setParentPin(clean);
    showBanner('success', 'PIN Orang Tua 4 digit berhasil disimpan dan aktif.');
  };

  const handleClearPin = async () => {
    await setParentPin(null);
    setPinInput('');
    showBanner('success', 'PIN Orang Tua dinonaktifkan.');
  };

  const handleSaveParentName = async () => {
    const res = await updateParentName(newParentName);
    if (!res.ok) {
      showBanner('error', res.message);
      return;
    }
    setEditNameOpen(false);
    showBanner('success', 'Nama akun orang tua berhasil diperbarui.');
  };

  const handleSavePassword = async () => {
    if (!oldPw) {
      showBanner('error', 'Masukkan kata sandi lama terlebih dahulu.');
      return;
    }
    if (newPw !== confirmNewPw) {
      showBanner('error', 'Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    const res = await changePassword(oldPw, newPw);
    if (!res.ok) {
      showBanner('error', res.message);
      return;
    }
    setOldPw('');
    setNewPw('');
    setConfirmNewPw('');
    setChangePwOpen(false);
    showBanner('success', 'Kata sandi akun keluarga berhasil diperbarui.');
  };

  const handleUpgradeGuest = async () => {
    if (upSaving) return;
    setUpError(null);
    if (upName.trim().length < 2) {
      setUpError('Nama orang tua minimal 2 huruf.');
      return;
    }
    if (!isValidEmail(upEmail)) {
      setUpError('Masukkan alamat email yang valid.');
      return;
    }
    const pwCheck = validatePasswordStrength(upPw);
    if (!pwCheck.valid) {
      setUpError(pwCheck.reason || 'Kata sandi belum memenuhi syarat.');
      return;
    }
    if (upPw !== upConfirmPw) {
      setUpError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setUpSaving(true);
    try {
      const res = await registerFamily({
        parentName: upName,
        email: upEmail,
        password: upPw,
        childName: profiles[0]?.name || 'Si Kecil',
        ageBracket: profiles[0]?.ageBracket || '6-8',
        migrateGuestProfiles: true,
      });
      if (!res.ok) {
        setUpError(res.message);
        return;
      }
      setUpgradeOpen(false);
      setUpName('');
      setUpEmail('');
      setUpPw('');
      setUpConfirmPw('');
      if (res.needsEmailConfirmation) {
        showBanner(
          'success',
          res.infoMessage ||
            'Akun Supabase dibuat! Cek email untuk konfirmasi lalu masuk kembali agar semua profil anak tersinkron.'
        );
      } else {
        showBanner(
          'success',
          'Akun keluarga berhasil dibuat & tersinkron ke Supabase! Semua profil anak dan progres membaca Anda telah dipindahkan.'
        );
      }
    } finally {
      setUpSaving(false);
    }
  };

  const handleManualSync = async () => {
    const ok = await syncNow();
    if (ok) {
      if (activeProfile?.id) {
        await loadStories(activeProfile.id);
      }
      await refreshSummaries();
      showBanner('success', 'Profil anak, favorit, dan progres baca berhasil disinkronkan ke Supabase Cloud.');
    } else {
      showBanner('error', 'Sinkronisasi tertunda karena koneksi belum tersedia. Data tetap aman di cache lokal.');
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    const action = confirmAction;
    setConfirmAction(null);

    if (action.type === 'delete-profile') {
      await deleteChildProfile(action.profile.id);
      showBanner('success', `Profil "${action.profile.name}" telah dihapus.`);
      await refreshSummaries();
      return;
    }

    if (action.type === 'reset-progress') {
      await resetChildProgress(action.profile.id);
      if (activeProfile?.id === action.profile.id) {
        await loadStories(action.profile.id);
      }
      await refreshSummaries();
      showBanner(
        'success',
        `Progres baca & streak untuk "${action.profile.name}" telah direset.`
      );
      return;
    }

    if (action.type === 'logout') {
      stopAudio();
      resetLibrary();
      await logout();
      router.replace('/(auth)/sign-in');
    }
  };

  const handleDeleteAccount = async () => {
    if (deletingAccount) return;
    if (deleteConfirmText.trim().toUpperCase() !== 'HAPUS') {
      setDeleteAccountError('Ketik kata HAPUS untuk mengonfirmasi penghapusan permanen.');
      return;
    }
    setDeleteAccountError(null);
    setDeletingAccount(true);
    try {
      stopAudio();
      resetLibrary();
      const res = await deleteCurrentAccount();
      if (!res.ok) {
        setDeleteAccountError(res.message);
        return;
      }
      setDeleteAccountOpen(false);
      setDeleteConfirmText('');
      router.replace({
        pathname: '/(auth)/sign-in',
        params: {
          info:
            res.infoMessage ||
            'Akun keluarga dan seluruh data profil anak telah dihapus permanen.',
        },
      });
    } finally {
      setDeletingAccount(false);
    }
  };

  const offlineCount = stories.filter((s) => s.isOfflineDownloaded).length;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) }]}>
        <Pressable
          onPress={() => router.navigate('/(drawer)/home')}
          hitSlop={10}
          style={styles.iconBtn}
          accessibilityLabel="Kembali ke Beranda"
        >
          <MaterialIcons name="arrow-back" size={20} color={COLORS.midnightBlue} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={styles.headerSub}>Kendali Keluarga</Text>
          <Text style={styles.headerTitle}>Pengaturan Orang Tua</Text>
        </View>

        <Pressable
          onPress={() => navigation.openDrawer()}
          hitSlop={10}
          style={styles.iconBtn}
          accessibilityLabel="Buka Menu"
        >
          <MaterialIcons name="menu" size={22} color={COLORS.midnightBlue} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 28) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {banner ? (
          <View
            style={[
              styles.banner,
              banner.type === 'error' ? styles.bannerError : styles.bannerSuccess,
            ]}
          >
            <MaterialIcons
              name={banner.type === 'error' ? 'error-outline' : 'check-circle'}
              size={18}
              color={banner.type === 'error' ? '#C0392B' : COLORS.emeraldLeaf}
            />
            <Text
              style={[
                styles.bannerText,
                banner.type === 'error' && styles.bannerTextError,
              ]}
            >
              {banner.text}
            </Text>
            <Pressable onPress={() => setBanner(null)} hitSlop={8}>
              <MaterialIcons name="close" size={16} color={COLORS.slateGray} />
            </Pressable>
          </View>
        ) : null}

        {/* Status Akun & Kelola Kredensial */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Akun Keluarga</Text>
            <View
              style={[
                styles.statusPill,
                sessionMode === 'account'
                  ? styles.statusPillAccount
                  : styles.statusPillGuest,
              ]}
            >
              <Text style={styles.statusPillText}>
                {sessionMode === 'account'
                  ? isSupabaseEnabled
                    ? 'Supabase Cloud'
                    : 'Tersimpan'
                  : 'Mode Tamu'}
              </Text>
            </View>
          </View>

          {sessionMode === 'account' ? (
            <>
              <View style={styles.accountInfoBox}>
                <Text style={styles.accountName}>{parentName}</Text>
                <Text style={styles.accountEmail}>{parentEmail}</Text>
              </View>

              {isAdmin ? (
                <ButtonPrimary
                  label="Buka Panel Admin Dongeng"
                  iconName="admin-panel-settings"
                  onPress={() => router.navigate('/(drawer)/admin' as Href)}
                />
              ) : null}

              {isSupabaseEnabled ? (
                <View style={styles.cloudSyncRow}>
                  <View style={styles.cloudSyncMeta}>
                    <MaterialIcons
                      name={
                        cloudSyncStatus === 'synced'
                          ? 'cloud-done'
                          : cloudSyncStatus === 'syncing'
                          ? 'cloud-sync'
                          : 'cloud-off'
                      }
                      size={18}
                      color={
                        cloudSyncStatus === 'synced'
                          ? COLORS.emeraldLeaf
                          : COLORS.sunsetOrange
                      }
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cloudSyncTitle}>
                        {cloudSyncStatus === 'syncing'
                          ? 'Menyinkronkan ke Supabase...'
                          : cloudSyncStatus === 'synced'
                          ? 'Tersinkron ke Supabase Cloud'
                          : 'Mode Offline (Cache Lokal)'}
                      </Text>
                      <Text style={styles.cloudSyncSub}>
                        {lastSyncedAt
                          ? `Terakhir sinkron: ${new Date(lastSyncedAt).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : 'Perubahan otomatis disinkronkan saat online'}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={handleManualSync}
                    disabled={cloudSyncStatus === 'syncing'}
                    style={styles.syncNowBtn}
                  >
                    <MaterialIcons name="sync" size={14} color={COLORS.midnightBlue} />
                    <Text style={styles.syncNowText}>Sinkron</Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.inlineActionsRow}>
                <Pressable
                  onPress={() => {
                    setEditNameOpen((v) => !v);
                    setChangePwOpen(false);
                  }}
                  style={styles.outlineBtn}
                >
                  <MaterialIcons name="edit" size={15} color={COLORS.midnightBlue} />
                  <Text style={styles.outlineBtnText}>Ubah Nama</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setChangePwOpen((v) => !v);
                    setEditNameOpen(false);
                  }}
                  style={styles.outlineBtn}
                >
                  <MaterialIcons name="vpn-key" size={15} color={COLORS.midnightBlue} />
                  <Text style={styles.outlineBtnText}>Ubah Sandi</Text>
                </Pressable>
              </View>

              {editNameOpen ? (
                <View style={styles.subForm}>
                  <TextInput
                    value={newParentName}
                    onChangeText={setNewParentName}
                    placeholder="Nama baru orang tua"
                    placeholderTextColor={COLORS.slateGrayLight}
                    style={styles.textField}
                  />
                  <Pressable onPress={handleSaveParentName} style={styles.savePinBtn}>
                    <Text style={styles.savePinText}>Simpan Nama</Text>
                  </Pressable>
                </View>
              ) : null}

              {changePwOpen ? (
                <View style={styles.subFormCol}>
                  <TextInput
                    value={oldPw}
                    onChangeText={setOldPw}
                    secureTextEntry
                    placeholder="Kata sandi lama"
                    placeholderTextColor={COLORS.slateGrayLight}
                    style={styles.textField}
                  />
                  <TextInput
                    value={newPw}
                    onChangeText={setNewPw}
                    secureTextEntry
                    placeholder="Kata sandi baru (min. 8 karakter, huruf & angka)"
                    placeholderTextColor={COLORS.slateGrayLight}
                    style={styles.textField}
                  />
                  <TextInput
                    value={confirmNewPw}
                    onChangeText={setConfirmNewPw}
                    secureTextEntry
                    placeholder="Ulangi kata sandi baru"
                    placeholderTextColor={COLORS.slateGrayLight}
                    style={styles.textField}
                  />
                  <Pressable onPress={handleSavePassword} style={styles.saveFullBtn}>
                    <Text style={styles.savePinText}>Perbarui Kata Sandi</Text>
                  </Pressable>
                </View>
              ) : null}
            </>
          ) : (
            <>
              <Text style={styles.cardSub}>
                Anda sedang menggunakan Mode Tamu. Daftarkan akun keluarga agar seluruh profil anak & progres membaca tersimpan aman di bawah akun Anda sendiri.
              </Text>
              <ButtonPrimary
                label="Tingkatkan ke Akun Keluarga"
                iconName="person-add"
                onPress={() => {
                  setUpError(null);
                  setUpgradeOpen(true);
                }}
              />
            </>
          )}
        </View>

        {/* PIN Parental Gate */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>PIN Keamanan Orang Tua</Text>
            <Text style={styles.pinBadge}>
              {parentPin ? 'PIN 4 Digit Aktif' : 'Soal Perkalian'}
            </Text>
          </View>
          <Text style={styles.cardSub}>
            Atur 4 digit PIN khusus akun ini untuk melindungi Pengaturan Orang Tua, atau kosongkan untuk memakai tantangan perkalian.
          </Text>
          <View style={styles.pinRow}>
            <TextInput
              value={pinInput}
              onChangeText={(t) => setPinInput(t.replace(/[^\d]/g, ''))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              placeholder="Masukkan 4 digit PIN"
              placeholderTextColor={COLORS.slateGrayLight}
              style={styles.pinInput}
            />
            <Pressable onPress={handleSavePin} style={styles.savePinBtn}>
              <Text style={styles.savePinText}>Simpan</Text>
            </Pressable>
          </View>
          {parentPin ? (
            <Pressable onPress={handleClearPin} style={styles.clearPinBtn}>
              <MaterialIcons name="lock-open" size={15} color={COLORS.lightSecondary} />
              <Text style={styles.clearPinText}>Hapus PIN & Kembali ke Soal Perkalian</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Manajemen Profil Anak & Statistik */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Profil Anak ({profiles.length})</Text>
            <Pressable
              onPress={() => {
                setEditingProfile(null);
                setProfileModalOpen(true);
              }}
              style={styles.addSmallBtn}
            >
              <MaterialIcons name="add" size={16} color={COLORS.white} />
              <Text style={styles.addSmallText}>Tambah</Text>
            </Pressable>
          </View>

          {profiles.map((p) => {
            const isCurrent = p.id === activeProfile?.id;
            const stats = summaries[p.id];
            return (
              <View key={p.id} style={styles.profileCardRow}>
                <View style={styles.profileRowTop}>
                  <ProfileAvatar avatarKey={p.avatarKey} size={42} />
                  <View style={{ flex: 1 }}>
                    <View style={styles.profileNameRow}>
                      <Text style={styles.profileName}>
                        {p.name} ({p.ageYears} Thn)
                      </Text>
                      {isCurrent ? (
                        <View style={styles.activeChip}>
                          <Text style={styles.activeChipText}>Aktif</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.profileMeta}>
                      Streak {p.streakCount}/7 • {stats?.completedCount ?? 0} selesai •{' '}
                      {stats?.favoriteCount ?? 0} favorit
                    </Text>
                  </View>
                </View>

                <View style={styles.profileActionRow}>
                  {!isCurrent ? (
                    <Pressable
                      onPress={async () => {
                        await selectProfile(p.id);
                        showBanner('success', `Berpindah ke profil "${p.name}".`);
                      }}
                      style={styles.switchBtn}
                    >
                      <Text style={styles.switchText}>Pakai</Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    onPress={() => {
                      setEditingProfile(p);
                      setProfileModalOpen(true);
                    }}
                    style={styles.smallActionBtn}
                  >
                    <MaterialIcons name="edit" size={15} color={COLORS.midnightBlue} />
                    <Text style={styles.smallActionText}>Ubah</Text>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      setConfirmAction({ type: 'reset-progress', profile: p })
                    }
                    style={styles.smallActionBtn}
                  >
                    <MaterialIcons name="restart-alt" size={15} color={COLORS.slateGray} />
                    <Text style={styles.smallActionText}>Reset</Text>
                  </Pressable>

                  {profiles.length > 1 ? (
                    <Pressable
                      onPress={() =>
                        setConfirmAction({ type: 'delete-profile', profile: p })
                      }
                      style={styles.dangerSmallBtn}
                    >
                      <MaterialIcons
                        name="delete-outline"
                        size={15}
                        color={COLORS.lightSecondary}
                      />
                      <Text style={styles.dangerSmallText}>Hapus</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        {/* Manajer Mode Cerita Offline */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Manajer Cerita Offline</Text>
            <Text style={styles.pinBadge}>
              {offlineCount}/{stories.length} Tersedia
            </Text>
          </View>
          <Text style={styles.cardSub}>
            Atur dongeng yang siap dibaca tanpa koneksi internet di perangkat ini.
          </Text>
          {stories.map((story) => (
            <View key={story.id} style={styles.offlineRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.offlineTitle}>{story.title}</Text>
                <Text style={styles.offlineMeta}>
                  {story.province} • {story.durationMinutes} Menit
                </Text>
              </View>
              <Switch
                value={story.isOfflineDownloaded}
                onValueChange={async () => {
                  const targetProfileId = activeProfile?.id ?? profiles[0]?.id;
                  if (!targetProfileId) return;
                  const nextStatus = !story.isOfflineDownloaded;
                  await toggleOffline(story.id, targetProfileId);
                  showBanner(
                    'success',
                    nextStatus
                      ? `"${story.title}" siap dibaca offline.`
                      : `"${story.title}" dihapus dari daftar offline.`
                  );
                }}
                trackColor={{ false: COLORS.borderSoft, true: COLORS.emeraldLeaf }}
                thumbColor={COLORS.white}
              />
            </View>
          ))}
        </View>

        {/* Privasi & Penghapusan Data (Kepatuhan Google Play Families) */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Privasi & Data Keluarga</Text>
            <View style={styles.safeKidBadge}>
              <MaterialIcons name="verified-user" size={13} color={COLORS.emeraldLeaf} />
              <Text style={styles.safeKidBadgeText}>Ramah Anak</Text>
            </View>
          </View>
          <Text style={styles.cardSub}>
            Dongeng Nusantara bebas iklan pihak ketiga, tidak memakai mikrofon/lokasi, dan melindungi pengaturan keluarga dengan Parental Gate.
          </Text>

          <Pressable
            onPress={() => setPrivacyOpen(true)}
            style={styles.privacyRowBtn}
            accessibilityRole="button"
            accessibilityLabel="Kebijakan Privasi"
          >
            <MaterialIcons name="policy" size={18} color={COLORS.midnightBlue} />
            <Text style={styles.privacyRowText}>Baca Kebijakan Privasi</Text>
            <MaterialIcons name="chevron-right" size={20} color={COLORS.slateGray} />
          </Pressable>

          <Pressable
            onPress={() => {
              setDeleteConfirmText('');
              setDeleteAccountError(null);
              setDeleteAccountOpen(true);
            }}
            style={styles.deleteAccountBtn}
            accessibilityRole="button"
            accessibilityLabel={
              sessionMode === 'account'
                ? 'Hapus Akun Permanen'
                : 'Hapus Data Tamu Lokal'
            }
          >
            <MaterialIcons name="delete-forever" size={18} color="#C0392B" />
            <Text style={styles.deleteAccountText}>
              {sessionMode === 'account'
                ? 'Hapus Akun & Semua Data Permanen'
                : 'Hapus Semua Data Mode Tamu'}
            </Text>
          </Pressable>
        </View>

        {/* Keluar Akun */}
        <Pressable
          onPress={() => setConfirmAction({ type: 'logout' })}
          style={styles.logoutCardBtn}
        >
          <MaterialIcons name="logout" size={18} color="#C0392B" />
          <Text style={styles.logoutCardText}>Keluar dari Akun Saat Ini</Text>
        </Pressable>
      </ScrollView>

      {/* Add / Edit Child Profile Modal */}
      <AddProfileModal
        visible={profileModalOpen}
        initialProfile={editingProfile}
        onClose={() => {
          setProfileModalOpen(false);
          setEditingProfile(null);
        }}
        onSave={async (input) => {
          if (input.id) {
            await editChildProfile({
              id: input.id,
              name: input.name,
              ageBracket: input.ageBracket,
              ageYears: input.ageYears,
              avatarKey: input.avatarKey,
            });
            showBanner('success', `Profil "${input.name}" berhasil diperbarui.`);
          } else {
            await addChildProfile({
              name: input.name,
              ageBracket: input.ageBracket,
              ageYears: input.ageYears,
              avatarKey: input.avatarKey,
            });
            showBanner('success', `Profil anak "${input.name}" berhasil ditambahkan.`);
          }
          await refreshSummaries();
        }}
      />

      {/* Upgrade Guest -> Family Account Modal */}
      <Modal
        visible={upgradeOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setUpgradeOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Daftar Akun Keluarga</Text>
              <Pressable
                onPress={() => setUpgradeOpen(false)}
                hitSlop={10}
                style={styles.modalCloseBtn}
              >
                <MaterialIcons name="close" size={20} color={COLORS.midnightBlue} />
              </Pressable>
            </View>
            <Text style={styles.cardSub}>
              Seluruh profil anak dan progres membaca di Mode Tamu akan langsung dipindahkan ke akun baru ini.
            </Text>

            {upError ? (
              <View style={[styles.banner, styles.bannerError]}>
                <MaterialIcons name="error-outline" size={16} color="#C0392B" />
                <Text style={[styles.bannerText, styles.bannerTextError]}>
                  {upError}
                </Text>
              </View>
            ) : null}

            <TextInput
              value={upName}
              onChangeText={setUpName}
              placeholder="Nama Lengkap Orang Tua"
              placeholderTextColor={COLORS.slateGrayLight}
              style={styles.textField}
            />
            <TextInput
              value={upEmail}
              onChangeText={setUpEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="Alamat Email (contoh: bunda@keluarga.id)"
              placeholderTextColor={COLORS.slateGrayLight}
              style={styles.textField}
            />
            <TextInput
              value={upPw}
              onChangeText={setUpPw}
              secureTextEntry
              placeholder="Kata Sandi (min. 8 karakter, huruf & angka)"
              placeholderTextColor={COLORS.slateGrayLight}
              style={styles.textField}
            />
            <TextInput
              value={upConfirmPw}
              onChangeText={setUpConfirmPw}
              secureTextEntry
              placeholder="Konfirmasi Kata Sandi"
              placeholderTextColor={COLORS.slateGrayLight}
              style={styles.textField}
            />
            <ButtonPrimary
              label={upSaving ? 'Menyimpan...' : 'Buat Akun & Simpan Data'}
              onPress={handleUpgradeGuest}
              disabled={upSaving}
            />
          </View>
        </View>
      </Modal>

      {/* Confirmation Modal */}
      <Modal
        visible={Boolean(confirmAction)}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmAction(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {confirmAction?.type === 'delete-profile'
                ? 'Hapus Profil Anak?'
                : confirmAction?.type === 'reset-progress'
                ? 'Reset Progres Baca?'
                : 'Keluar dari Akun?'}
            </Text>
            <Text style={styles.cardSub}>
              {confirmAction?.type === 'delete-profile'
                ? `Profil "${confirmAction.profile.name}" beserta seluruh progres membaca dan favoritnya akan dihapus permanen.`
                : confirmAction?.type === 'reset-progress'
                ? `Riwayat halaman baca, favorit, dan tantangan 7 hari untuk "${confirmAction.profile.name}" akan kembali dari awal.`
                : 'Anda akan kembali ke layar Masuk. Data akun dan profil anak tetap aman tersimpan di perangkat.'}
            </Text>
            <View style={styles.confirmRow}>
              <Pressable
                onPress={() => setConfirmAction(null)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Batal</Text>
              </Pressable>
              <Pressable
                onPress={executeConfirmAction}
                style={styles.confirmDangerBtn}
              >
                <Text style={styles.confirmDangerText}>
                  {confirmAction?.type === 'delete-profile'
                    ? 'Hapus'
                    : confirmAction?.type === 'reset-progress'
                    ? 'Reset'
                    : 'Keluar'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Kebijakan Privasi (In-App — Ramah Anak & Google Play Compliant) */}
      <Modal
        visible={privacyOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPrivacyOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: '82%' }]}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Kebijakan Privasi</Text>
              <Pressable onPress={() => setPrivacyOpen(false)} hitSlop={10}>
                <MaterialIcons name="close" size={20} color={COLORS.midnightBlue} />
              </Pressable>
            </View>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 10, paddingBottom: 8 }}
            >
              <Text style={styles.privacySectionTitle}>1. Data yang Dikumpulkan</Text>
              <Text style={styles.privacyBody}>
                Untuk Akun Keluarga, kami menyimpan nama orang tua, alamat email (untuk autentikasi Supabase), nama panggilan/rentang usia profil anak, cerita favorit, serta progres membaca. Pada Mode Tamu, data hanya tersimpan lokal di perangkat Anda.
              </Text>
              <Text style={styles.privacySectionTitle}>2. Keamanan &amp; Privasi Anak</Text>
              <Text style={styles.privacyBody}>
                Dongeng Nusantara dirancang untuk anak usia 3–10 tahun tanpa iklan pihak ketiga, tanpa pelacakan lintas aplikasi, serta tanpa izin mikrofon, kamera, atau lokasi GPS. Pengaturan akun dilindungi Parental Gate.
              </Text>
              <Text style={styles.privacySectionTitle}>3. Penyimpanan &amp; Enkripsi</Text>
              <Text style={styles.privacyBody}>
                Data akun keluarga dikirim melalui koneksi terenkripsi HTTPS ke Supabase Cloud dengan kontrol akses Row-Level Security (RLS) sehingga hanya pemilik akun yang dapat membaca atau mengubah data keluarganya.
              </Text>
              <Text style={styles.privacySectionTitle}>4. Hak Penghapusan Data</Text>
              <Text style={styles.privacyBody}>
                Orang tua dapat menghapus profil anak atau menghapus akun secara permanen kapan saja melalui tombol &quot;Hapus Akun &amp; Semua Data Permanen&quot; di halaman Pengaturan Orang Tua ini.
              </Text>
            </ScrollView>
            <ButtonPrimary label="Tutup" onPress={() => setPrivacyOpen(false)} />
          </View>
        </View>
      </Modal>

      {/* Modal Konfirmasi Hapus Akun Permanen */}
      <Modal
        visible={deleteAccountOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteAccountOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>
                {sessionMode === 'account' ? 'Hapus Akun Permanen?' : 'Hapus Data Tamu?'}
              </Text>
              <Pressable onPress={() => setDeleteAccountOpen(false)} hitSlop={10}>
                <MaterialIcons name="close" size={20} color={COLORS.midnightBlue} />
              </Pressable>
            </View>
            <Text style={styles.cardSub}>
              {sessionMode === 'account'
                ? `Tindakan ini tidak dapat dibatalkan. Akun ${parentEmail}, seluruh profil anak (${profiles.length}), favorit, dan progres membaca di perangkat serta Supabase akan dihapus permanen.`
                : 'Seluruh profil anak, favorit, dan progres membaca Mode Tamu di perangkat ini akan dihapus permanen.'}
            </Text>
            {deleteAccountError ? (
              <View style={[styles.banner, styles.bannerError]}>
                <MaterialIcons name="error-outline" size={16} color="#C0392B" />
                <Text style={[styles.bannerText, styles.bannerTextError]}>
                  {deleteAccountError}
                </Text>
              </View>
            ) : null}
            <TextInput
              value={deleteConfirmText}
              onChangeText={(t) => {
                setDeleteConfirmText(t);
                if (deleteAccountError) setDeleteAccountError(null);
              }}
              autoCapitalize="characters"
              placeholder='Ketik "HAPUS" untuk konfirmasi'
              placeholderTextColor={COLORS.slateGrayLight}
              style={styles.textField}
            />
            <View style={styles.confirmRow}>
              <Pressable
                onPress={() => setDeleteAccountOpen(false)}
                style={styles.cancelBtn}
                disabled={deletingAccount}
              >
                <Text style={styles.cancelBtnText}>Batal</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleDeleteAccount()}
                style={[
                  styles.confirmDangerBtn,
                  deletingAccount && { opacity: 0.6 },
                ]}
                disabled={deletingAccount}
              >
                <Text style={styles.confirmDangerText}>
                  {deletingAccount ? 'Menghapus...' : 'Hapus Permanen'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.warmCream,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSoft,
    backgroundColor: COLORS.white,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerSub: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.slateGray,
  },
  headerTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: COLORS.midnightBlue,
  },
  scrollContent: {
    padding: 24,
    gap: 16,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  bannerSuccess: {
    backgroundColor: COLORS.emeraldLeafLight,
    borderColor: 'rgba(27, 142, 131, 0.35)',
  },
  bannerError: {
    backgroundColor: '#FDEDEC',
    borderColor: '#F5B7B1',
  },
  bannerText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.midnightBlue,
  },
  bannerTextError: {
    color: '#922B21',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    padding: 18,
    gap: 10,
  },
  cardTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.midnightBlue,
  },
  cardSub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.slateGray,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  statusPillAccount: {
    backgroundColor: COLORS.emeraldLeafLight,
  },
  statusPillGuest: {
    backgroundColor: COLORS.softPeach,
  },
  statusPillText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.midnightBlue,
  },
  accountInfoBox: {
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 2,
  },
  accountName: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.midnightBlue,
  },
  accountEmail: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.slateGray,
  },
  inlineActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    backgroundColor: COLORS.warmCream,
  },
  outlineBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  subForm: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  subFormCol: {
    gap: 8,
    marginTop: 4,
  },
  textField: {
    flex: 1,
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.midnightBlue,
  },
  pinBadge: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.emeraldLeaf,
  },
  pinRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  pinInput: {
    flex: 1,
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.midnightBlue,
  },
  savePinBtn: {
    backgroundColor: COLORS.midnightBlue,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveFullBtn: {
    backgroundColor: COLORS.midnightBlue,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  savePinText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.white,
  },
  clearPinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  clearPinText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.lightSecondary,
  },
  addSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.sunsetOrange,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  addSmallText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.white,
  },
  profileCardRow: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSoft,
    gap: 10,
  },
  profileRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileName: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.midnightBlue,
  },
  activeChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.emeraldLeafLight,
  },
  activeChipText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: COLORS.emeraldLeaf,
  },
  profileMeta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.slateGray,
    marginTop: 2,
  },
  profileActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  switchBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.midnightBlue,
  },
  switchText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.white,
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  smallActionText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.midnightBlue,
  },
  dangerSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: '#FDEDEC',
    borderWidth: 1,
    borderColor: '#F5B7B1',
  },
  dangerSmallText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: '#C0392B',
  },
  offlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSoft,
  },
  offlineTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.midnightBlue,
  },
  offlineMeta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.slateGray,
  },
  logoutCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.full,
    backgroundColor: '#FDEDEC',
    borderWidth: 1,
    borderColor: '#F5B7B1',
  },
  logoutCardText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: '#C0392B',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 34, 70, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    gap: 12,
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
  confirmRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.midnightBlue,
  },
  confirmDangerBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
    backgroundColor: '#C0392B',
    alignItems: 'center',
  },
  confirmDangerText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.white,
  },
  cloudSyncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#EDF9F5',
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#C6EBDD',
  },
  cloudSyncMeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cloudSyncTitle: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  cloudSyncSub: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.slateGray,
  },
  syncNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  syncNowText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.midnightBlue,
  },
  safeKidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EDF9F5',
    borderWidth: 1,
    borderColor: '#C6EBDD',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  safeKidBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.emeraldLeaf,
  },
  privacyRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  privacyRowText: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.midnightBlue,
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF5F4',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#F5B7B1',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  deleteAccountText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: '#C0392B',
  },
  privacySectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.midnightBlue,
    marginTop: 4,
  },
  privacyBody: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.slateGray,
  },
});
