import { create } from 'zustand';
import {
  getStoriesWithProgress,
  getStoryRatingSummaries,
  mergeCloudCatalog,
  toggleStoryFavorite,
  toggleStoryOffline,
  upsertReadingProgress,
  upsertStoryRating,
} from '@/db/database';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  pullCatalogFromCloud,
  pullStoryRatingSummaries,
  pushReadingProgressToCloud,
  pushStoryRatingToCloud,
} from '@/lib/supabaseSync';
import { useSessionStore } from '@/store/useSessionStore';
import type { IslandName, StoryRatingSummary, StoryWithProgress } from '@/types/models';

export type BookshelfTab = 'all' | 'favorites' | 'completed';
export type SortOrder = 'recent' | 'title';

function mergeRatingSummaries(
  localSummaries: StoryRatingSummary[],
  cloudSummaries: StoryRatingSummary[]
): StoryRatingSummary[] {
  const localByStory = new Map(localSummaries.map((item) => [item.storyId, item]));
  const cloudByStory = new Map(cloudSummaries.map((item) => [item.storyId, item]));
  const storyIds = new Set([...localByStory.keys(), ...cloudByStory.keys()]);

  return [...storyIds]
    .map((storyId) => {
      const local = localByStory.get(storyId);
      const cloud = cloudByStory.get(storyId);
      // Cloud digunakan bila sudah memiliki lebih banyak penilaian; jika belum,
      // rating lokal terbaru tetap terlihat di carousel.
      return cloud && (!local || cloud.ratingCount > local.ratingCount) ? cloud : local!;
    })
    .sort((a, b) => b.averageRating - a.averageRating || b.ratingCount - a.ratingCount);
}

interface LibraryState {
  stories: StoryWithProgress[];
  ratingSummaries: StoryRatingSummary[];
  isLoading: boolean;
  isSyncingCatalog: boolean;
  hasSyncedCatalogOnce: boolean;
  selectedIsland: IslandName;
  searchQuery: string;
  bookshelfTab: BookshelfTab;
  sortOrder: SortOrder;
  loadStories: (profileId: string) => Promise<void>;
  syncCatalogFromCloud: (profileId?: string) => Promise<boolean>;
  setSelectedIsland: (island: IslandName) => void;
  setSearchQuery: (query: string) => void;
  setBookshelfTab: (tab: BookshelfTab) => void;
  setSortOrder: (order: SortOrder) => void;
  toggleFavorite: (profileId: string, storyId: string) => Promise<void>;
  saveProgress: (
    profileId: string,
    storyId: string,
    currentPage: number,
    totalPages: number,
    isCompleted: boolean
  ) => Promise<void>;
  toggleOffline: (storyId: string, profileId: string) => Promise<void>;
  rateStory: (profileId: string, storyId: string, rating: number) => Promise<void>;
  resetLibrary: () => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  stories: [],
  ratingSummaries: [],
  isLoading: false,
  isSyncingCatalog: false,
  hasSyncedCatalogOnce: false,
  selectedIsland: 'Semua',
  searchQuery: '',
  bookshelfTab: 'all',
  sortOrder: 'recent',

  loadStories: async (profileId: string) => {
    set({ isLoading: true });
    const stories = await getStoriesWithProgress(profileId);
    const ratingSummaries = await getStoryRatingSummaries();
    set({ stories, ratingSummaries, isLoading: false });

    if (isSupabaseConfigured) {
      void pullStoryRatingSummaries().then((cloudSummaries) => {
        // Jangan timpa rating lokal (termasuk mode web/guest) dengan respons cloud kosong.
        if (cloudSummaries && cloudSummaries.length > 0) {
          set((state) => ({
            ratingSummaries: mergeRatingSummaries(state.ratingSummaries, cloudSummaries),
          }));
        }
      });
    }

    // Pull latest stories & pages from Supabase once per session (picks up Admin additions automatically!)
    if (isSupabaseConfigured && !get().hasSyncedCatalogOnce && !get().isSyncingCatalog) {
      void get().syncCatalogFromCloud(profileId);
    }
  },

  syncCatalogFromCloud: async (profileId?: string) => {
    if (!isSupabaseConfigured) return false;
    if (get().isSyncingCatalog) return false;
    set({ isSyncingCatalog: true });
    try {
      const cloud = await pullCatalogFromCloud();
      if (!cloud || cloud.stories.length === 0) {
        set({ isSyncingCatalog: false, hasSyncedCatalogOnce: true });
        return false;
      }
      await mergeCloudCatalog(
        cloud.stories,
        cloud.storyPages,
        cloud.bedtimeTracks
      );
      const targetProfileId =
        profileId || useSessionStore.getState().activeProfile?.id || '__admin__';
      const refreshed = await getStoriesWithProgress(targetProfileId);
      set({
        stories: refreshed,
        isSyncingCatalog: false,
        hasSyncedCatalogOnce: true,
      });
      return true;
    } catch {
      set({ isSyncingCatalog: false });
      return false;
    }
  },

  setSelectedIsland: (island) => set({ selectedIsland: island }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setBookshelfTab: (tab) => set({ bookshelfTab: tab }),
  setSortOrder: (order) => set({ sortOrder: order }),

  toggleFavorite: async (profileId: string, storyId: string) => {
    const target = get().stories.find((s) => s.id === storyId);
    const nextFav = !(target?.isFavorite ?? false);
    const currentPage = target?.currentPage ?? 1;
    const totalPages = target?.totalPages ?? 1;
    const isCompleted = target?.isCompleted ?? false;
    const updatedAt = new Date().toISOString();

    set({
      stories: get().stories.map((s) =>
        s.id === storyId ? { ...s, isFavorite: nextFav, updatedAt } : s
      ),
    });

    await toggleStoryFavorite(profileId, storyId, nextFav, totalPages);

    const session = useSessionStore.getState();
    if (
      isSupabaseConfigured &&
      session.sessionMode === 'account' &&
      session.activeAccountId
    ) {
      const synced = await pushReadingProgressToCloud(session.activeAccountId, {
        profileId,
        storyId,
        currentPage,
        totalPages,
        isFavorite: nextFav,
        isCompleted,
        updatedAt,
      });
      session.markCloudSynced(synced);
    }
  },

  saveProgress: async (profileId, storyId, currentPage, totalPages, isCompleted) => {
    const target = get().stories.find((s) => s.id === storyId);
    const mergedCompleted = Boolean(target?.isCompleted || isCompleted);
    const isFavorite = Boolean(target?.isFavorite);
    const updatedAt = new Date().toISOString();

    set({
      stories: get().stories.map((s) =>
        s.id === storyId
          ? {
              ...s,
              currentPage,
              totalPages,
              isCompleted: mergedCompleted,
              updatedAt,
            }
          : s
      ),
    });
    await upsertReadingProgress({
      profileId,
      storyId,
      currentPage,
      totalPages,
      isCompleted: mergedCompleted,
    });

    const session = useSessionStore.getState();
    if (
      isSupabaseConfigured &&
      session.sessionMode === 'account' &&
      session.activeAccountId
    ) {
      const synced = await pushReadingProgressToCloud(session.activeAccountId, {
        profileId,
        storyId,
        currentPage,
        totalPages,
        isFavorite,
        isCompleted: mergedCompleted,
        updatedAt,
      });
      session.markCloudSynced(synced);
    }
  },

  toggleOffline: async (storyId: string, profileId: string) => {
    const target = get().stories.find((s) => s.id === storyId);
    const nextOffline = !(target?.isOfflineDownloaded ?? false);
    await toggleStoryOffline(storyId, nextOffline);
    await get().loadStories(profileId);
  },

  rateStory: async (profileId, storyId, rating) => {
    await upsertStoryRating({ profileId, storyId, rating });
    set({ ratingSummaries: await getStoryRatingSummaries() });
    const session = useSessionStore.getState();
    if (isSupabaseConfigured && session.sessionMode === 'account' && session.activeAccountId) {
      const synced = await pushStoryRatingToCloud(session.activeAccountId, {
        profileId,
        storyId,
        rating,
      });
      session.markCloudSynced(synced);
      if (synced) {
        const cloudSummaries = await pullStoryRatingSummaries();
        if (cloudSummaries && cloudSummaries.length > 0) {
          set((state) => ({
            ratingSummaries: mergeRatingSummaries(state.ratingSummaries, cloudSummaries),
          }));
        }
      }
    }
  },

  resetLibrary: () =>
    set({
      stories: [],
      ratingSummaries: [],
      isLoading: false,
      isSyncingCatalog: false,
      hasSyncedCatalogOnce: false,
      selectedIsland: 'Semua',
      searchQuery: '',
      bookshelfTab: 'all',
      sortOrder: 'recent',
    }),
}));
