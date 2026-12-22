import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRouter } from 'expo-router';
import type { DrawerNavigationProp } from 'expo-router/drawer';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfileAvatar, StoryArtwork } from '@/components/StoryArtwork';
import { StoryCard } from '@/components/StoryCard';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/constants/theme';
import { useAudioStore } from '@/store/useAudioStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useSessionStore } from '@/store/useSessionStore';
import type { IslandName } from '@/types/models';

const ISLAND_FILTERS: { key: IslandName; label: string }[] = [
  { key: 'Semua', label: 'Semua' },
  { key: 'Jawa', label: 'Jawa' },
  { key: 'Sumatera', label: 'Sumatera' },
  { key: 'Kalimantan', label: 'Kalimantan' },
  { key: 'Sulawesi', label: 'Sulawesi' },
  { key: 'Papua', label: 'Papua' },
];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat Pagi,';
  if (hour < 15) return 'Selamat Siang,';
  if (hour < 18) return 'Selamat Sore,';
  return 'Selamat Malam,';
}

function placeHighestRatingInCenter<T>(items: T[]): T[] {
  const centered: Array<T | undefined> = Array(items.length);
  const middle = Math.floor(items.length / 2);

  items.forEach((item, index) => {
    if (index === 0) {
      centered[middle] = item;
      return;
    }
    const distance = Math.ceil(index / 2);
    const targetIndex = index % 2 === 1 ? middle - distance : middle + distance;
    centered[targetIndex] = item;
  });

  return centered.filter((item): item is T => item !== undefined);
}

export default function HomeDashboardScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<Record<string, undefined>>>();
  const insets = useSafeAreaInsets();

  const activeProfile = useSessionStore((s) => s.activeProfile);
  // Lima kartu dimulai dari kartu tengah agar rating tertinggi langsung fokus.
  const [activeTopRatedIndex, setActiveTopRatedIndex] = useState(2);
  const [topRatedViewportWidth, setTopRatedViewportWidth] = useState(0);
  const topRatedScrollRef = useRef<ScrollViewInstance>(null);
  const stories = useLibraryStore((s) => s.stories);
  const ratingSummaries = useLibraryStore((s) => s.ratingSummaries);
  const selectedIsland = useLibraryStore((s) => s.selectedIsland);
  const searchQuery = useLibraryStore((s) => s.searchQuery);
  const loadStories = useLibraryStore((s) => s.loadStories);
  const setSelectedIsland = useLibraryStore((s) => s.setSelectedIsland);
  const setSearchQuery = useLibraryStore((s) => s.setSearchQuery);

  const sleepTimerMinutes = useAudioStore((s) => s.sleepTimerMinutes);
  const remainingSeconds = useAudioStore((s) => s.remainingSeconds);
  const playTrackByStoryIdOrDefault = useAudioStore(
    (s) => s.playTrackByStoryIdOrDefault
  );

  useEffect(() => {
    if (activeProfile?.id) {
      loadStories(activeProfile.id);
    }
  }, [activeProfile?.id, loadStories]);

  const featuredStory = useMemo(
    () => stories.find((s) => s.isFeatured) ?? stories[0] ?? null,
    [stories]
  );

  const topRatedStories = useMemo(() => {
    const ratingsByStory = new Map(ratingSummaries.map((item) => [item.storyId, item]));
    const ratedStories = stories
      .filter((story) => ratingsByStory.has(story.id))
      .sort((a, b) => {
        const aRating = ratingsByStory.get(a.id)!;
        const bRating = ratingsByStory.get(b.id)!;
        return bRating.averageRating - aRating.averageRating || bRating.ratingCount - aRating.ratingCount;
      })
      .slice(0, 5)
      .map((story) => ({ story, summary: ratingsByStory.get(story.id)! }));

    // Tetap tampilkan lima slide bila katalog memiliki cukup dongeng. Saat sebuah
    // dongeng baru diberi rating, ia otomatis masuk urutan rating tertinggi.
    const fillerStories = stories
      .filter((story) => !ratingsByStory.has(story.id))
      .filter((story) => !ratedStories.some((item) => item.story.id === story.id))
      .slice(0, Math.max(0, 5 - ratedStories.length))
      .map((story) => ({ story, summary: null }));

    return placeHighestRatingInCenter([...ratedStories, ...fillerStories]);
  }, [stories, ratingSummaries]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((s) => {
      const islandMatch =
        selectedIsland === 'Semua' || s.island === selectedIsland;
      const queryMatch =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.province.toLowerCase().includes(q) ||
        s.island.toLowerCase().includes(q);
      return islandMatch && queryMatch;
    });
  }, [stories, selectedIsland, searchQuery]);

  const gridRows = useMemo(() => {
    const rows: (typeof filteredStories)[] = [];
    for (let i = 0; i < filteredStories.length; i += 2) {
      rows.push(filteredStories.slice(i, i + 2));
    }
    return rows;
  }, [filteredStories]);

  const timerLabel =
    remainingSeconds > 0
      ? `${Math.ceil(remainingSeconds / 60)}m`
      : sleepTimerMinutes > 0
      ? `${sleepTimerMinutes}m`
      : 'Off';

  useEffect(() => {
    if (!topRatedViewportWidth || topRatedStories.length === 0) return;
    topRatedScrollRef.current?.scrollTo({
      x: Math.floor(topRatedStories.length / 2) * 192,
      animated: false,
    });
  }, [topRatedViewportWidth, topRatedStories.length]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <LinearGradient
        colors={[COLORS.softPeach, COLORS.warmCream]}
        style={[styles.header, { paddingTop: Math.max(insets.top, 14) }]}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.push('/profile-picker')}
            style={styles.profileGroup}
          >
            <View style={styles.avatarRing}>
              <ProfileAvatar
                avatarKey={activeProfile?.avatarKey ?? 'kancil'}
                size={44}
              />
            </View>
            <View>
              <Text style={styles.greetingSub}>{getTimeGreeting()}</Text>
              <Text style={styles.greetingName} numberOfLines={1}>
                {activeProfile?.name ?? 'Adik'}
              </Text>
            </View>
          </Pressable>

          <View style={styles.headerControls}>
            <Pressable
              onPress={() => router.navigate('/(drawer)/bedtime-audio')}
              style={styles.timerPill}
              accessibilityLabel="Atur Timer Pengantar Tidur"
            >
              <MaterialIcons name="bedtime" size={16} color={COLORS.goldenYellow} />
              <Text style={styles.timerText}>{timerLabel}</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.openDrawer()}
              style={styles.menuBtn}
              accessibilityLabel="Buka Menu Navigasi Utama"
            >
              <MaterialIcons name="menu" size={24} color={COLORS.midnightBlue} />
            </Pressable>
          </View>
        </View>

        <View style={styles.searchBar}>
          <MaterialIcons name="search" size={20} color={COLORS.slateGray} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari Si Kancil, Danau Toba..."
            placeholderTextColor={COLORS.slateGrayLight}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={10}>
              <MaterialIcons name="close" size={18} color={COLORS.slateGray} />
            </Pressable>
          ) : (
            <Pressable
              onPress={() => {
                setSelectedIsland('Semua');
                setSearchQuery('');
              }}
              hitSlop={10}
              accessibilityLabel="Reset filter"
            >
              <MaterialIcons name="tune" size={20} color={COLORS.slateGray} />
            </Pressable>
          )}
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 28) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Featured Hero Banner */}
        {featuredStory ? (
          <Pressable
            onPress={() => router.push(`/story/${featuredStory.id}`)}
            style={styles.heroBannerWrap}
          >
            <LinearGradient
              colors={[COLORS.midnightBlue, '#262B5C', COLORS.twilightPurple]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[styles.heroBanner, SHADOWS.card]}
            >
              <View style={styles.heroTopRow}>
                <View style={styles.heroBadge}>
                  <MaterialIcons name="star" size={14} color={COLORS.goldenAccent} />
                  <Text style={styles.heroBadgeText}>Pilihan Malam Ini</Text>
                </View>
                <Text style={styles.heroDuration}>
                  {featuredStory.durationMinutes} Menit • Audio
                </Text>
              </View>

              <View style={styles.heroMidRow}>
                <StoryArtwork
                  artworkKey={featuredStory.artworkKey}
                  imageUrl={featuredStory.coverImageUrl}
                  style={styles.heroThumb}
                  size="sm"
                />
                <View style={styles.heroCopy}>
                  <Text style={styles.heroTitle} numberOfLines={2}>
                    {featuredStory.title}
                  </Text>
                  <Text style={styles.heroDesc} numberOfLines={2}>
                    {featuredStory.synopsis}
                  </Text>
                </View>
              </View>

              <View style={styles.heroFooter}>
                <View style={styles.narratorRow}>
                  <MaterialIcons
                    name="volume-up"
                    size={18}
                    color={COLORS.goldenAccent}
                  />
                  <Text style={styles.narratorText}>
                    {featuredStory.narratorName}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    playTrackByStoryIdOrDefault(featuredStory.id);
                    router.navigate('/(drawer)/bedtime-audio');
                  }}
                  style={styles.playPill}
                >
                  <MaterialIcons
                    name="play-arrow"
                    size={18}
                    color={COLORS.sunsetOrange}
                  />
                  <Text style={styles.playPillText}>Dengarkan</Text>
                </Pressable>
              </View>
            </LinearGradient>
          </Pressable>
        ) : null}

        {topRatedStories.length > 0 ? (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Rating Tertinggi</Text>
                <Text style={styles.sectionSub}>Pilihan pembaca yang sudah menamatkan cerita</Text>
              </View>
            </View>
            <View
              style={styles.topRatedViewport}
              onLayout={(event) => setTopRatedViewportWidth(event.nativeEvent.layout.width)}
            >
              <ScrollView
                ref={topRatedScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                  styles.topRatedScroll,
                  { paddingHorizontal: Math.max(0, (topRatedViewportWidth - 180) / 2) },
                ]}
                snapToInterval={192}
                decelerationRate="fast"
                onScroll={(event) => {
                  const nextIndex = Math.round(event.nativeEvent.contentOffset.x / 192);
                  setActiveTopRatedIndex(Math.max(0, Math.min(nextIndex, topRatedStories.length - 1)));
                }}
                scrollEventThrottle={16}
              >
                {topRatedStories.map(({ story, summary }) => (
                  <Pressable
                    key={story.id}
                    onPress={() => router.push(`/story/${story.id}`)}
                    style={[styles.topRatedCard, SHADOWS.card]}
                    accessibilityLabel={`Buka dongeng ${story.title}`}
                  >
                    <StoryArtwork
                      artworkKey={story.artworkKey}
                      imageUrl={story.coverImageUrl}
                      style={styles.topRatedArtwork}
                      size="sm"
                    />
                    {summary ? (
                      <View style={styles.topRatedBadge}>
                        <MaterialIcons name="star" size={14} color={COLORS.goldenAccent} />
                        <Text style={styles.topRatedScore}>{summary.averageRating.toFixed(1)}</Text>
                      </View>
                    ) : null}
                    <LinearGradient
                      colors={['transparent', 'rgba(10, 13, 31, 0.96)']}
                      style={styles.topRatedOverlay}
                    >
                      <Text style={styles.topRatedTitle} numberOfLines={2}>{story.title}</Text>
                      <Text style={styles.topRatedVotes}>
                        {summary ? `${summary.ratingCount} penilaian` : 'Belum ada penilaian'}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <View style={styles.carouselIndicator} accessibilityLabel="Indikator halaman rating tertinggi">
              {topRatedStories.map((item, index) => (
                <View
                  key={item.story.id}
                  style={[
                    styles.carouselDot,
                    index === Math.min(activeTopRatedIndex, topRatedStories.length - 1) &&
                      styles.carouselDotActive,
                  ]}
                />
              ))}
            </View>
          </View>
        ) : null}

        {/* Island Categories */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Jelajah Nusantara</Text>
            <Pressable onPress={() => setSelectedIsland('Semua')} hitSlop={8}>
              <Text style={styles.sectionLink}>Semua Pulau</Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
          >
            {ISLAND_FILTERS.map((item) => {
              const active = selectedIsland === item.key;
              const count =
                item.key === 'Semua'
                  ? stories.length
                  : stories.filter((s) => s.island === item.key).length;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setSelectedIsland(item.key)}
                  style={[styles.islandChip, active && styles.islandChipActive]}
                >
                  <Text
                    style={[
                      styles.islandChipText,
                      active && styles.islandChipTextActive,
                    ]}
                  >
                    {item.label} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Popular Stories Grid */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Dongeng Populer</Text>
              <Text style={styles.sectionSub}>
                Cerita santai bernuansa tenang & mendidik
              </Text>
            </View>
            <Pressable
              onPress={() => router.navigate('/(drawer)/bookshelf')}
              hitSlop={8}
            >
              <Text style={styles.sectionLink}>Lihat Semua</Text>
            </Pressable>
          </View>

          {filteredStories.length === 0 ? (
            <View style={styles.emptyBox}>
              <MaterialIcons name="search-off" size={32} color={COLORS.slateGray} />
              <Text style={styles.emptyText}>
                Belum ada cerita untuk pencarian atau filter tersebut.
              </Text>
              <Pressable
                onPress={() => {
                  setSelectedIsland('Semua');
                  setSearchQuery('');
                }}
                style={[styles.islandChip, styles.islandChipActive]}
              >
                <Text style={[styles.islandChipText, styles.islandChipTextActive]}>
                  Tampilkan Semua Cerita
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.gridWrap}>
              {gridRows.map((row, rIdx) => (
                <View key={rIdx} style={styles.gridRow}>
                  {row.map((story) => (
                    <StoryCard
                      key={story.id}
                      story={story}
                      onPress={() => router.push(`/story/${story.id}`)}
                    />
                  ))}
                  {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* 7-Day Streak Card */}
        <View style={styles.streakCard}>
          <View style={styles.streakLeft}>
            <View style={styles.streakIconCircle}>
              <MaterialIcons
                name="military-tech"
                size={22}
                color={COLORS.goldenAccent}
              />
            </View>
            <View style={styles.streakCopy}>
              <Text style={styles.streakTitle}>Tantangan 7 Hari</Text>
              <Text style={styles.streakBody}>
                {activeProfile?.name ?? 'Adik'} sudah membaca{' '}
                {activeProfile?.streakCount ?? 0} malam berturut-turut.
              </Text>
            </View>
          </View>
          <View style={styles.streakBadge}>
            <Text style={styles.streakBadgeText}>
              {activeProfile?.streakCount ?? 0}/7
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.warmCream,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 14,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarRing: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: COLORS.sunsetOrange,
    padding: 1,
    backgroundColor: COLORS.warmCreamAlt,
  },
  greetingSub: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.slateGray,
  },
  greetingName: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    color: COLORS.midnightBlue,
    maxWidth: 160,
  },
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  timerText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.midnightBlue,
    paddingVertical: 2,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 6,
    gap: 22,
  },
  heroBannerWrap: {
    width: '100%',
  },
  heroBanner: {
    borderRadius: RADIUS.lg,
    padding: 18,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(30, 34, 70, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  heroBadgeText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.goldenAccent,
  },
  heroDuration: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.warmCreamAlt,
  },
  heroMidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroThumb: {
    width: 78,
    height: 78,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  heroCopy: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    fontFamily: FONTS.bold,
    fontSize: 19,
    lineHeight: 25,
    color: COLORS.warmCream,
  },
  heroDesc: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(255, 249, 240, 0.88)',
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  narratorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  narratorText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.warmCream,
  },
  playPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  playPillText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  sectionBlock: {
    gap: 12,
  },
  topRatedScroll: {
    gap: 12,
  },
  topRatedViewport: {
    width: '100%',
  },
  carouselIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
  },
  carouselDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.borderSoft,
  },
  carouselDotActive: {
    width: 18,
    backgroundColor: COLORS.sunsetOrange,
  },
  topRatedCard: {
    width: 180,
    height: 258,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  topRatedArtwork: {
    width: '100%',
    height: '100%',
  },
  topRatedBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(30, 34, 70, 0.9)',
  },
  topRatedOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingTop: 42,
    paddingBottom: 12,
    gap: 3,
  },
  topRatedScore: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.white,
  },
  topRatedTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    lineHeight: 18,
    color: COLORS.white,
  },
  topRatedVotes: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: 'rgba(255, 249, 240, 0.82)',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: COLORS.midnightBlue,
  },
  sectionSub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.slateGray,
    marginTop: 2,
  },
  sectionLink: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
    textDecorationLine: 'underline',
  },
  chipsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  islandChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  islandChipActive: {
    backgroundColor: COLORS.midnightBlue,
    borderColor: COLORS.midnightBlue,
  },
  islandChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  islandChipTextActive: {
    color: COLORS.white,
  },
  gridWrap: {
    gap: 12,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  emptyBox: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  emptyText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.slateGray,
    textAlign: 'center',
  },
  streakCard: {
    backgroundColor: COLORS.emeraldLeafLight,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(27, 142, 131, 0.3)',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  streakLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  streakIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.midnightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakCopy: {
    flex: 1,
    gap: 2,
  },
  streakTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.midnightBlue,
  },
  streakBody: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.midnightBlue,
  },
  streakBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.midnightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.white,
  },
});
