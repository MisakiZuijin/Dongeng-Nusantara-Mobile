import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { ProfileAvatar } from '@/components/StoryArtwork';
import { COLORS, FONTS, RADIUS } from '@/constants/theme';
import { defaultAgeForBracket } from '@/store/useSessionStore';
import type { AgeBracket, AvatarKey, ChildProfile } from '@/types/models';

interface AddProfileModalProps {
  visible: boolean;
  initialProfile?: ChildProfile | null;
  onClose: () => void;
  onSave: (input: {
    id?: string;
    name: string;
    ageBracket: AgeBracket;
    ageYears: number;
    avatarKey: AvatarKey;
  }) => Promise<void>;
}

const AVATARS: { key: AvatarKey; label: string }[] = [
  { key: 'kancil', label: 'Kancil' },
  { key: 'cendrawasih', label: 'Cendrawasih' },
  { key: 'komodo', label: 'Komodo' },
  { key: 'jalak', label: 'Jalak Bali' },
];

const AGE_BRACKETS: { key: AgeBracket; label: string; ages: number[] }[] = [
  { key: '3-5', label: '3–5 Thn', ages: [3, 4, 5] },
  { key: '6-8', label: '6–8 Thn', ages: [6, 7, 8] },
  { key: '9-12', label: '9–12 Thn', ages: [9, 10, 11, 12] },
];

export function AddProfileModal({
  visible,
  initialProfile,
  onClose,
  onSave,
}: AddProfileModalProps) {
  const isEditing = Boolean(initialProfile);
  const [name, setName] = useState('');
  const [ageBracket, setAgeBracket] = useState<AgeBracket>('6-8');
  const [ageYears, setAgeYears] = useState<number>(7);
  const [avatarKey, setAvatarKey] = useState<AvatarKey>('kancil');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (initialProfile) {
      setName(initialProfile.name);
      setAgeBracket(initialProfile.ageBracket);
      setAgeYears(initialProfile.ageYears);
      setAvatarKey(initialProfile.avatarKey);
    } else {
      setName('');
      setAgeBracket('6-8');
      setAgeYears(7);
      setAvatarKey('kancil');
    }
    setErrorText(null);
  }, [visible, initialProfile]);

  const currentAges =
    AGE_BRACKETS.find((b) => b.key === ageBracket)?.ages ?? [6, 7, 8];

  const handleSelectBracket = (nextBracket: AgeBracket) => {
    setAgeBracket(nextBracket);
    const validAges = AGE_BRACKETS.find((b) => b.key === nextBracket)?.ages ?? [];
    if (!validAges.includes(ageYears)) {
      setAgeYears(defaultAgeForBracket(nextBracket));
    }
  };

  const handleSave = async () => {
    if (saving) return;
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setErrorText('Masukkan nama panggilan anak minimal 2 huruf.');
      return;
    }

    setSaving(true);
    setErrorText(null);
    try {
      await onSave({
        id: initialProfile?.id,
        name: trimmed,
        ageBracket,
        ageYears,
        avatarKey,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>
              {isEditing ? 'Ubah Profil Anak' : 'Tambah Profil Anak'}
            </Text>
            <Pressable onPress={onClose} hitSlop={12} style={styles.closeBtn}>
              <MaterialIcons name="close" size={20} color={COLORS.midnightBlue} />
            </Pressable>
          </View>

          {errorText ? (
            <View style={styles.errorBanner}>
              <MaterialIcons name="error-outline" size={16} color="#C0392B" />
              <Text style={styles.errorText}>{errorText}</Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nama Panggilan Anak</Text>
            <TextInput
              value={name}
              onChangeText={(t) => {
                setName(t);
                if (errorText) setErrorText(null);
              }}
              placeholder="Contoh: Adik Arka"
              placeholderTextColor={COLORS.slateGrayLight}
              style={styles.input}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Rentang & Usia Anak</Text>
            <View style={styles.row3}>
              {AGE_BRACKETS.map((item) => {
                const active = ageBracket === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => handleSelectBracket(item.key)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.ageRow}>
              {currentAges.map((age) => {
                const active = ageYears === age;
                return (
                  <Pressable
                    key={age}
                    onPress={() => setAgeYears(age)}
                    style={[styles.agePill, active && styles.agePillActive]}
                  >
                    <Text style={[styles.agePillText, active && styles.agePillTextActive]}>
                      {age} Thn
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Pilih Karakter Avatar</Text>
            <View style={styles.avatarRow}>
              {AVATARS.map((item) => {
                const active = avatarKey === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setAvatarKey(item.key)}
                    style={[styles.avatarChoice, active && styles.avatarChoiceActive]}
                  >
                    <ProfileAvatar avatarKey={item.key} size={48} />
                    <Text style={styles.avatarLabel} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <ButtonPrimary
            label={
              saving
                ? 'Menyimpan...'
                : isEditing
                ? 'Simpan Perubahan'
                : 'Simpan Profil Anak'
            }
            onPress={handleSave}
            disabled={saving}
            trailingIconName="check"
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 34, 70, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: 24,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    color: COLORS.midnightBlue,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FDEDEC',
    borderWidth: 1,
    borderColor: '#F5B7B1',
    borderRadius: RADIUS.md,
    padding: 10,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: '#922B21',
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.midnightBlue,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.midnightBlue,
  },
  row3: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.default,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: 'rgba(255, 122, 69, 0.14)',
    borderColor: COLORS.sunsetOrange,
    borderWidth: 2,
  },
  chipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.midnightBlue,
  },
  chipTextActive: {
    fontFamily: FONTS.bold,
    color: COLORS.lightSecondary,
  },
  ageRow: {
    flexDirection: 'row',
    gap: 8,
  },
  agePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    alignItems: 'center',
  },
  agePillActive: {
    backgroundColor: COLORS.midnightBlue,
    borderColor: COLORS.midnightBlue,
  },
  agePillText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  agePillTextActive: {
    color: COLORS.white,
  },
  avatarRow: {
    flexDirection: 'row',
    gap: 8,
  },
  avatarChoice: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: RADIUS.default,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    backgroundColor: COLORS.warmCream,
    gap: 6,
  },
  avatarChoiceActive: {
    borderColor: COLORS.sunsetOrange,
    borderWidth: 2,
    backgroundColor: COLORS.white,
  },
  avatarLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.midnightBlue,
  },
});
