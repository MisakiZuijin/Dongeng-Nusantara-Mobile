import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS, FONTS } from '@/constants/theme';
import type { AvatarKey, StoryArtworkKey } from '@/types/models';

const KANCIL_AVATAR = require('../../assets/images/avatar_kancil.png');
const CENDRAWASIH_AVATAR = require('../../assets/images/avatar_cendrawasih.png');
const KOMODO_AVATAR = require('../../assets/images/avatar_komodo.jpg');
const JALAK_AVATAR = require('../../assets/images/avatar_jalak.jpg');

const ARTWORK_IMAGES: Partial<Record<StoryArtworkKey, number>> = {
  'timun-mas': require('../../assets/images/story_timun_mas.png'),
  'sang-kancil': require('../../assets/images/story_sang_kancil.jpg'),
  'danau-toba': require('../../assets/images/story_danau_toba.jpg'),
  'bawang-merah': require('../../assets/images/story_bawang_merah.png'),
  'pesut-mahakam': require('../../assets/images/story_pesut_mahakam.jpg'),
  'nene-mallomo': require('../../assets/images/story_nene_mallomo.jpg'),
  'cendrawasih-papua': require('../../assets/images/story_cendrawasih_papua.jpg'),
  gamelan: require('../../assets/images/bedtime_gamelan.png'),
  nature: require('../../assets/images/bedtime_nature.jpg'),
};

const AVATAR_IMAGES: Partial<Record<AvatarKey, number>> = {
  kancil: KANCIL_AVATAR,
  cendrawasih: CENDRAWASIH_AVATAR,
  komodo: KOMODO_AVATAR,
  jalak: JALAK_AVATAR,
};

interface StoryArtworkProps {
  artworkKey: StoryArtworkKey;
  imageOverride?: number;
  imageUrl?: string | null;
  style?: StyleProp<ViewStyle>;
  badgeText?: string;
  size?: 'sm' | 'md' | 'lg';
}

const ARTWORK_THEME: Record<
  StoryArtworkKey,
  {
    colors: [string, string];
    icon: keyof typeof MaterialIcons.glyphMap;
    accentColor: string;
    subtitle: string;
  }
> = {
  'timun-mas': {
    colors: ['#1E2246', '#FF7A45'],
    icon: 'auto-awesome',
    accentColor: COLORS.goldenAccent,
    subtitle: 'Jawa Tengah',
  },
  'sang-kancil': {
    colors: ['#262B5C', '#1B8E83'],
    icon: 'pets',
    accentColor: COLORS.goldenAccent,
    subtitle: 'Jawa Barat',
  },
  'danau-toba': {
    colors: ['#1B8E83', '#1E2246'],
    icon: 'waves',
    accentColor: '#E6F9F7',
    subtitle: 'Sumatera Utara',
  },
  'bawang-merah': {
    colors: ['#3A3F7A', '#FFB800'],
    icon: 'spa',
    accentColor: COLORS.warmCream,
    subtitle: 'Riau',
  },
  'pesut-mahakam': {
    colors: ['#145E73', '#1B8E83'],
    icon: 'water',
    accentColor: '#E6F9F7',
    subtitle: 'Kalimantan Timur',
  },
  'nene-mallomo': {
    colors: ['#2C234B', '#C98A2E'],
    icon: 'balance',
    accentColor: COLORS.goldenAccent,
    subtitle: 'Sulawesi Selatan',
  },
  'cendrawasih-papua': {
    colors: ['#165B4C', '#F29F05'],
    icon: 'flutter-dash',
    accentColor: COLORS.goldenAccent,
    subtitle: 'Papua Barat',
  },
  gamelan: {
    colors: ['#181B3A', '#3A3F7A'],
    icon: 'music-note',
    accentColor: COLORS.goldenAccent,
    subtitle: 'Gamelan Malam',
  },
  nature: {
    colors: ['#1E2246', '#1B8E83'],
    icon: 'nights-stay',
    accentColor: COLORS.goldenAccent,
    subtitle: 'Suara Alam',
  },
  custom: {
    colors: ['#1E2246', '#FF7A45'],
    icon: 'auto-stories',
    accentColor: COLORS.goldenAccent,
    subtitle: 'Dongeng Nusantara',
  },
};

export function StoryArtwork({
  artworkKey,
  imageOverride,
  imageUrl,
  style,
  badgeText,
  size = 'md',
}: StoryArtworkProps) {
  const theme = ARTWORK_THEME[artworkKey] ?? ARTWORK_THEME.custom;
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 68 : 42;
  const isCustomUploadedUrl = Boolean(imageUrl && imageUrl.includes('/uploads/'));
  const localArtwork = ARTWORK_IMAGES[artworkKey];
  const resolvedSource =
    imageOverride ??
    (isCustomUploadedUrl && imageUrl
      ? { uri: imageUrl }
      : localArtwork ?? (imageUrl ? { uri: imageUrl } : undefined));

  return (
    <LinearGradient
      colors={theme.colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, style]}
    >
      <View style={styles.glowCircle} />
      {resolvedSource ? (
        <Image source={resolvedSource} style={styles.kancilFill} contentFit="cover" />
      ) : (
        <View style={styles.centerContent}>
          <View style={styles.iconOrb}>
            <MaterialIcons name={theme.icon} size={iconSize} color={theme.accentColor} />
          </View>
          {size === 'lg' ? <Text style={styles.subLabel}>{theme.subtitle}</Text> : null}
        </View>
      )}
      {badgeText ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText} numberOfLines={1}>
            {badgeText}
          </Text>
        </View>
      ) : null}
    </LinearGradient>
  );
}

export function ProfileAvatar({
  avatarKey,
  size = 84,
}: {
  avatarKey: AvatarKey;
  size?: number;
}) {
  const avatarImage = AVATAR_IMAGES[avatarKey];
  if (avatarImage) {
    return (
      <Image
        source={avatarImage}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        contentFit="cover"
      />
    );
  }

  const iconMap: Record<AvatarKey, keyof typeof MaterialIcons.glyphMap> = {
    kancil: 'pets',
    cendrawasih: 'flutter-dash',
    komodo: 'terrain',
    jalak: 'music-note',
  };
  const bgMap: Record<AvatarKey, string> = {
    kancil: COLORS.sunsetOrange,
    cendrawasih: COLORS.emeraldLeaf,
    komodo: '#1B8E83',
    jalak: '#4A519A',
  };

  return (
    <View
      style={[
        styles.avatarFallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bgMap[avatarKey],
        },
      ]}
    >
      <MaterialIcons
        name={iconMap[avatarKey]}
        size={Math.round(size * 0.46)}
        color={COLORS.goldenAccent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glowCircle: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 209, 102, 0.16)',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  iconOrb: {
    padding: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  subLabel: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.warmCreamAlt,
    letterSpacing: 0.4,
  },
  kancilFill: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    maxWidth: '72%',
    backgroundColor: 'rgba(30, 34, 70, 0.88)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    fontFamily: FONTS.semiBold,
    fontSize: 10,
    color: COLORS.white,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
