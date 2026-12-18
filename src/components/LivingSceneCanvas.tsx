import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { AnimatedSceneActors } from '@/components/AnimatedSceneActors';
import { StoryArtwork } from '@/components/StoryArtwork';
import type {
  SceneActorType,
  SceneAmbientTheme,
  SceneCameraPreset,
  SceneCueType,
  StoryArtworkKey,
} from '@/types/models';

export interface ActiveSceneCue {
  id: number;
  cueType: SceneCueType;
  caption: string;
}

interface LivingSceneCanvasProps {
  pageId: string;
  artworkKey: StoryArtworkKey;
  imageOverride?: number;
  imageUrl?: string | null;
  cueImageOverride?: number;
  cueImageUrl?: string | null;
  isCueMorphed?: boolean;
  ambientTheme: SceneAmbientTheme;
  cameraPreset: SceneCameraPreset;
  sceneActor?: SceneActorType;
  isNarrating: boolean;
  activeCue: ActiveSceneCue | null;
}

interface AmbientSpec {
  id: number;
  leftPct: number;
  topPct: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  driftY: number;
  color: string;
  rotateDeg?: number;
}

const AMBIENT_SPECS: Record<SceneAmbientTheme, AmbientSpec[]> = {
  sunbeams: [
    { id: 0, leftPct: 14, topPct: 22, size: 7, duration: 4800, delay: 0, driftX: 20, driftY: -26, color: '#FFF4C2' },
    { id: 1, leftPct: 32, topPct: 48, size: 5, duration: 5400, delay: 600, driftX: 16, driftY: -32, color: '#FFE082' },
    { id: 2, leftPct: 55, topPct: 30, size: 8, duration: 4500, delay: 1100, driftX: 18, driftY: -24, color: '#FFF8DC' },
    { id: 3, leftPct: 74, topPct: 56, size: 6, duration: 5200, delay: 300, driftX: 14, driftY: -30, color: '#FFD166' },
    { id: 4, leftPct: 22, topPct: 68, size: 5, duration: 5800, delay: 900, driftX: 22, driftY: -28, color: '#FFF4C2' },
    { id: 5, leftPct: 84, topPct: 28, size: 6, duration: 4900, delay: 1400, driftX: -12, driftY: -24, color: '#FFE082' },
  ],
  fireflies: [
    { id: 0, leftPct: 16, topPct: 34, size: 8, duration: 3600, delay: 0, driftX: 24, driftY: -18, color: '#FFE57F' },
    { id: 1, leftPct: 34, topPct: 62, size: 7, duration: 4200, delay: 500, driftX: -22, driftY: -24, color: '#D4FF66' },
    { id: 2, leftPct: 58, topPct: 26, size: 9, duration: 3900, delay: 900, driftX: 20, driftY: 16, color: '#FFD166' },
    { id: 3, leftPct: 76, topPct: 52, size: 6, duration: 3400, delay: 300, driftX: -26, driftY: -16, color: '#FFE57F' },
    { id: 4, leftPct: 26, topPct: 78, size: 7, duration: 4400, delay: 1100, driftX: 18, driftY: -22, color: '#FFEA8A' },
    { id: 5, leftPct: 68, topPct: 74, size: 8, duration: 3800, delay: 700, driftX: -18, driftY: -20, color: '#D4FF66' },
    { id: 6, leftPct: 48, topPct: 44, size: 6, duration: 4100, delay: 1400, driftX: 22, driftY: 14, color: '#FFD166' },
    { id: 7, leftPct: 86, topPct: 32, size: 7, duration: 3700, delay: 200, driftX: -20, driftY: 18, color: '#FFE57F' },
  ],
  sparkles: [
    { id: 0, leftPct: 18, topPct: 26, size: 9, duration: 2900, delay: 0, driftX: 10, driftY: -24, color: '#FFD166' },
    { id: 1, leftPct: 44, topPct: 46, size: 11, duration: 3200, delay: 400, driftX: -12, driftY: -28, color: '#FFF7D6' },
    { id: 2, leftPct: 66, topPct: 24, size: 8, duration: 2600, delay: 800, driftX: 12, driftY: -22, color: '#FFB800' },
    { id: 3, leftPct: 82, topPct: 52, size: 10, duration: 3400, delay: 200, driftX: -10, driftY: -26, color: '#FFF7D6' },
    { id: 4, leftPct: 28, topPct: 68, size: 9, duration: 3000, delay: 1000, driftX: 14, driftY: -30, color: '#FFD166' },
    { id: 5, leftPct: 56, topPct: 64, size: 8, duration: 2800, delay: 600, driftX: -14, driftY: -24, color: '#FFE082' },
    { id: 6, leftPct: 38, topPct: 22, size: 7, duration: 3100, delay: 1200, driftX: 8, driftY: -20, color: '#FFFFFF' },
  ],
  stars: [
    { id: 0, leftPct: 14, topPct: 18, size: 9, duration: 2400, delay: 0, driftX: 6, driftY: -10, color: '#FFF7D6' },
    { id: 1, leftPct: 30, topPct: 14, size: 11, duration: 2800, delay: 450, driftX: -6, driftY: -8, color: '#FFD166' },
    { id: 2, leftPct: 50, topPct: 22, size: 8, duration: 2200, delay: 900, driftX: 5, driftY: -12, color: '#FFFFFF' },
    { id: 3, leftPct: 70, topPct: 16, size: 12, duration: 3000, delay: 250, driftX: -5, driftY: -10, color: '#FFE082' },
    { id: 4, leftPct: 86, topPct: 26, size: 9, duration: 2500, delay: 750, driftX: -8, driftY: -8, color: '#FFF7D6' },
    { id: 5, leftPct: 22, topPct: 36, size: 7, duration: 2700, delay: 1100, driftX: 8, driftY: -10, color: '#FFD166' },
    { id: 6, leftPct: 62, topPct: 34, size: 8, duration: 2600, delay: 550, driftX: -6, driftY: -12, color: '#FFFFFF' },
    { id: 7, leftPct: 40, topPct: 42, size: 7, duration: 2900, delay: 1300, driftX: 6, driftY: -10, color: '#FFE082' },
  ],
  leaves: [
    { id: 0, leftPct: 12, topPct: 12, size: 13, duration: 5400, delay: 0, driftX: 52, driftY: 86, color: '#68C481', rotateDeg: 140 },
    { id: 1, leftPct: 36, topPct: 8, size: 11, duration: 6000, delay: 900, driftX: 44, driftY: 96, color: '#8DE09A', rotateDeg: -120 },
    { id: 2, leftPct: 62, topPct: 14, size: 14, duration: 5100, delay: 1700, driftX: 48, driftY: 88, color: '#39A86A', rotateDeg: 160 },
    { id: 3, leftPct: 82, topPct: 10, size: 12, duration: 5700, delay: 500, driftX: -36, driftY: 92, color: '#A5E887', rotateDeg: -150 },
    { id: 4, leftPct: 24, topPct: 32, size: 10, duration: 5200, delay: 1300, driftX: 42, driftY: 74, color: '#68C481', rotateDeg: 110 },
    { id: 5, leftPct: 52, topPct: 26, size: 12, duration: 5900, delay: 2100, driftX: 38, driftY: 82, color: '#7ED68D', rotateDeg: -130 },
  ],
  vines: [
    { id: 0, leftPct: 15, topPct: 68, size: 14, duration: 4200, delay: 0, driftX: 28, driftY: -54, color: '#45B873', rotateDeg: 95 },
    { id: 1, leftPct: 35, topPct: 76, size: 12, duration: 4600, delay: 600, driftX: -24, driftY: -62, color: '#7EE08A', rotateDeg: -110 },
    { id: 2, leftPct: 58, topPct: 72, size: 15, duration: 3900, delay: 1100, driftX: 30, driftY: -58, color: '#2F9E64', rotateDeg: 125 },
    { id: 3, leftPct: 78, topPct: 66, size: 13, duration: 4400, delay: 300, driftX: -26, driftY: -52, color: '#9BE888', rotateDeg: -90 },
    { id: 4, leftPct: 46, topPct: 82, size: 11, duration: 4100, delay: 900, driftX: 22, driftY: -68, color: '#5FD182', rotateDeg: 140 },
    { id: 5, leftPct: 24, topPct: 52, size: 12, duration: 4800, delay: 1400, driftX: 26, driftY: -44, color: '#8DE09A', rotateDeg: -120 },
  ],
  bamboo: [
    { id: 0, leftPct: 10, topPct: 18, size: 13, duration: 4800, delay: 0, driftX: 54, driftY: 66, color: '#88DF8B', rotateDeg: 120 },
    { id: 1, leftPct: 30, topPct: 12, size: 12, duration: 5200, delay: 700, driftX: 48, driftY: 78, color: '#53BE74', rotateDeg: -135 },
    { id: 2, leftPct: 56, topPct: 22, size: 14, duration: 4600, delay: 1300, driftX: 46, driftY: 64, color: '#B3F09A', rotateDeg: 110 },
    { id: 3, leftPct: 78, topPct: 16, size: 11, duration: 5000, delay: 400, driftX: 42, driftY: 74, color: '#6AD181', rotateDeg: -105 },
    { id: 4, leftPct: 42, topPct: 42, size: 10, duration: 4900, delay: 1600, driftX: 50, driftY: 54, color: '#9EE897', rotateDeg: 130 },
  ],
  river: [
    { id: 0, leftPct: 16, topPct: 68, size: 8, duration: 3200, delay: 0, driftX: 44, driftY: -6, color: '#D7F9FF' },
    { id: 1, leftPct: 40, topPct: 76, size: 7, duration: 3600, delay: 500, driftX: 50, driftY: 5, color: '#9CEEFF' },
    { id: 2, leftPct: 66, topPct: 70, size: 9, duration: 3000, delay: 1000, driftX: 42, driftY: -5, color: '#FFFFFF' },
    { id: 3, leftPct: 28, topPct: 84, size: 7, duration: 3400, delay: 300, driftX: 48, driftY: 4, color: '#BFF5FF' },
    { id: 4, leftPct: 54, topPct: 82, size: 8, duration: 3100, delay: 800, driftX: 40, driftY: -6, color: '#E4FCFF' },
    { id: 5, leftPct: 76, topPct: 78, size: 6, duration: 3500, delay: 1300, driftX: 38, driftY: 5, color: '#A3F0FF' },
  ],
  waves: [
    { id: 0, leftPct: 12, topPct: 62, size: 10, duration: 2600, delay: 0, driftX: 56, driftY: -14, color: '#E8FCFF' },
    { id: 1, leftPct: 32, topPct: 72, size: 9, duration: 2900, delay: 350, driftX: 48, driftY: -18, color: '#9BEBFF' },
    { id: 2, leftPct: 54, topPct: 66, size: 11, duration: 2500, delay: 700, driftX: -52, driftY: -16, color: '#FFFFFF' },
    { id: 3, leftPct: 74, topPct: 74, size: 9, duration: 2800, delay: 200, driftX: -46, driftY: -14, color: '#7AE2FF' },
    { id: 4, leftPct: 24, topPct: 82, size: 8, duration: 2700, delay: 950, driftX: 52, driftY: -12, color: '#D4F8FF' },
    { id: 5, leftPct: 64, topPct: 84, size: 10, duration: 3000, delay: 500, driftX: -48, driftY: -16, color: '#BFF5FF' },
  ],
  mud: [
    { id: 0, leftPct: 16, topPct: 84, size: 14, duration: 2600, delay: 0, driftX: 6, driftY: -68, color: '#FF9F43' },
    { id: 1, leftPct: 32, topPct: 88, size: 18, duration: 3000, delay: 550, driftX: -8, driftY: -78, color: '#FFC048' },
    { id: 2, leftPct: 50, topPct: 82, size: 16, duration: 2400, delay: 1000, driftX: 10, driftY: -72, color: '#FF7A45' },
    { id: 3, leftPct: 68, topPct: 86, size: 15, duration: 2800, delay: 300, driftX: -6, driftY: -74, color: '#FFB84D' },
    { id: 4, leftPct: 82, topPct: 84, size: 13, duration: 2700, delay: 800, driftX: -10, driftY: -66, color: '#FF9F43' },
    { id: 5, leftPct: 42, topPct: 78, size: 12, duration: 2500, delay: 1350, driftX: 8, driftY: -64, color: '#FFD166' },
  ],
  rain: [
    { id: 0, leftPct: 10, topPct: 4, size: 22, duration: 1350, delay: 0, driftX: -22, driftY: 220, color: '#D6EEFF' },
    { id: 1, leftPct: 22, topPct: 8, size: 26, duration: 1250, delay: 250, driftX: -24, driftY: 230, color: '#BCE4FF' },
    { id: 2, leftPct: 36, topPct: 2, size: 20, duration: 1450, delay: 500, driftX: -20, driftY: 215, color: '#E3F4FF' },
    { id: 3, leftPct: 48, topPct: 6, size: 24, duration: 1300, delay: 150, driftX: -22, driftY: 225, color: '#BCE4FF' },
    { id: 4, leftPct: 62, topPct: 4, size: 26, duration: 1400, delay: 700, driftX: -24, driftY: 230, color: '#D6EEFF' },
    { id: 5, leftPct: 74, topPct: 8, size: 20, duration: 1200, delay: 400, driftX: -20, driftY: 220, color: '#E3F4FF' },
    { id: 6, leftPct: 86, topPct: 2, size: 24, duration: 1350, delay: 850, driftX: -22, driftY: 225, color: '#BCE4FF' },
    { id: 7, leftPct: 94, topPct: 10, size: 18, duration: 1280, delay: 600, driftX: -18, driftY: 210, color: '#D6EEFF' },
  ],
  storm: [
    { id: 0, leftPct: 14, topPct: 6, size: 24, duration: 1180, delay: 0, driftX: -28, driftY: 230, color: '#C6E7FF' },
    { id: 1, leftPct: 28, topPct: 4, size: 28, duration: 1100, delay: 220, driftX: -30, driftY: 240, color: '#A5D8FF' },
    { id: 2, leftPct: 44, topPct: 8, size: 22, duration: 1240, delay: 440, driftX: -26, driftY: 225, color: '#D9F0FF' },
    { id: 3, leftPct: 58, topPct: 2, size: 26, duration: 1120, delay: 120, driftX: -28, driftY: 235, color: '#A5D8FF' },
    { id: 4, leftPct: 72, topPct: 6, size: 24, duration: 1200, delay: 620, driftX: -30, driftY: 230, color: '#C6E7FF' },
    { id: 5, leftPct: 86, topPct: 4, size: 22, duration: 1150, delay: 340, driftX: -26, driftY: 225, color: '#D9F0FF' },
  ],
  feathers: [
    { id: 0, leftPct: 16, topPct: 72, size: 16, duration: 4800, delay: 0, driftX: 34, driftY: -94, color: '#FFD166', rotateDeg: 45 },
    { id: 1, leftPct: 34, topPct: 78, size: 14, duration: 5200, delay: 650, driftX: -28, driftY: -102, color: '#FF7A45', rotateDeg: -50 },
    { id: 2, leftPct: 54, topPct: 74, size: 18, duration: 4500, delay: 1200, driftX: 30, driftY: -98, color: '#FFB800', rotateDeg: 40 },
    { id: 3, leftPct: 74, topPct: 68, size: 15, duration: 5000, delay: 350, driftX: -32, driftY: -90, color: '#FFE58F', rotateDeg: -45 },
    { id: 4, leftPct: 44, topPct: 62, size: 13, duration: 4700, delay: 1600, driftX: 26, driftY: -86, color: '#FF9F43', rotateDeg: 55 },
    { id: 5, leftPct: 84, topPct: 76, size: 15, duration: 5400, delay: 900, driftX: -30, driftY: -96, color: '#FFD166', rotateDeg: -40 },
  ],
};

function AmbientParticle({
  spec,
  theme,
}: {
  spec: AmbientSpec;
  theme: SceneAmbientTheme;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    const isOneWayLoop =
      theme === 'rain' ||
      theme === 'storm' ||
      theme === 'leaves' ||
      theme === 'bamboo' ||
      theme === 'mud' ||
      theme === 'feathers';

    progress.value = withDelay(
      spec.delay,
      withRepeat(
        withTiming(1, {
          duration: spec.duration,
          easing: isOneWayLoop ? Easing.linear : Easing.inOut(Easing.sin),
        }),
        -1,
        !isOneWayLoop
      )
    );
    return () => cancelAnimation(progress);
  }, [progress, spec.delay, spec.duration, theme]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const tx = spec.driftX * p;
    const ty = spec.driftY * p;

    if (theme === 'rain' || theme === 'storm') {
      const opacity = p < 0.12 ? p / 0.12 : p > 0.85 ? (1 - p) / 0.15 : 0.72;
      return {
        opacity,
        transform: [{ translateX: tx }, { translateY: ty }, { rotate: '12deg' }],
      };
    }

    if (theme === 'mud') {
      const opacity = p < 0.15 ? p / 0.15 : p > 0.78 ? (1 - p) / 0.22 : 0.78;
      const scale = 0.55 + p * 0.85;
      return {
        opacity,
        transform: [{ translateX: tx }, { translateY: ty }, { scale }],
      };
    }

    if (theme === 'leaves' || theme === 'vines' || theme === 'bamboo' || theme === 'feathers') {
      const opacity = p < 0.15 ? p / 0.15 : p > 0.82 ? (1 - p) / 0.18 : 0.82;
      const rot = (spec.rotateDeg ?? 60) * p;
      return {
        opacity,
        transform: [{ translateX: tx }, { translateY: ty }, { rotate: `${rot}deg` }],
      };
    }

    if (theme === 'stars' || theme === 'sparkles') {
      const opacity = 0.22 + Math.sin(p * Math.PI) * 0.78;
      const scale = 0.65 + Math.sin(p * Math.PI) * 0.6;
      return {
        opacity,
        transform: [{ translateX: tx }, { translateY: ty }, { rotate: '45deg' }, { scale }],
      };
    }

    // fireflies, sunbeams, river, waves
    const opacity = 0.28 + Math.sin(p * Math.PI) * 0.68;
    const scale = 0.75 + Math.sin(p * Math.PI) * 0.45;
    return {
      opacity,
      transform: [{ translateX: tx }, { translateY: ty }, { scale }],
    };
  });

  const isRain = theme === 'rain' || theme === 'storm';
  const isLeaf = theme === 'leaves' || theme === 'vines' || theme === 'bamboo';
  const isFeather = theme === 'feathers';
  const isStar = theme === 'stars' || theme === 'sparkles';
  const isMud = theme === 'mud';

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.particleBase,
        {
          left: `${spec.leftPct}%`,
          top: `${spec.topPct}%`,
          width: isRain ? 2.5 : isFeather ? spec.size * 1.45 : spec.size,
          height: isRain ? spec.size : isFeather ? spec.size * 0.52 : spec.size,
          borderRadius: isStar
            ? 2
            : isLeaf
            ? spec.size * 0.15
            : isFeather
            ? spec.size
            : spec.size / 2,
          borderTopLeftRadius: isLeaf ? spec.size : undefined,
          borderBottomRightRadius: isLeaf ? spec.size : undefined,
          backgroundColor: isMud ? 'rgba(255, 168, 60, 0.35)' : spec.color,
          borderWidth: isMud ? 2 : 0,
          borderColor: isMud ? spec.color : 'transparent',
        },
        animStyle,
      ]}
    />
  );
}

function WaterWaveRibbons({ intense }: { intense: boolean }) {
  const driftA = useSharedValue(0);
  const driftB = useSharedValue(0);

  useEffect(() => {
    driftA.value = withRepeat(
      withTiming(1, {
        duration: intense ? 2400 : 4400,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true
    );
    driftB.value = withRepeat(
      withTiming(1, {
        duration: intense ? 3000 : 5200,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true
    );
    return () => {
      cancelAnimation(driftA);
      cancelAnimation(driftB);
    };
  }, [driftA, driftB, intense]);

  const ribbonA = useAnimatedStyle(() => ({
    transform: [
      { translateX: -28 + driftA.value * 56 },
      { translateY: Math.sin(driftA.value * Math.PI) * (intense ? -8 : -4) },
    ],
  }));

  const ribbonB = useAnimatedStyle(() => ({
    transform: [
      { translateX: 28 - driftB.value * 56 },
      { translateY: Math.sin(driftB.value * Math.PI) * (intense ? 7 : 3) },
    ],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          styles.waveRibbon,
          {
            bottom: '18%',
            height: intense ? 26 : 16,
            backgroundColor: intense
              ? 'rgba(130, 232, 255, 0.32)'
              : 'rgba(180, 244, 255, 0.18)',
          },
          ribbonA,
        ]}
      />
      <Animated.View
        style={[
          styles.waveRibbon,
          {
            bottom: '6%',
            height: intense ? 32 : 20,
            backgroundColor: intense
              ? 'rgba(72, 202, 228, 0.36)'
              : 'rgba(116, 224, 245, 0.22)',
          },
          ribbonB,
        ]}
      />
    </View>
  );
}

function SunbeamOverlay() {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withRepeat(
      withTiming(1, { duration: 4800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => cancelAnimation(shimmer);
  }, [shimmer]);

  const beamStyle = useAnimatedStyle(() => ({
    opacity: 0.14 + shimmer.value * 0.16,
    transform: [{ translateX: -14 + shimmer.value * 28 }, { rotate: '22deg' }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.sunbeamRay, { left: '6%' }, beamStyle]} />
      <Animated.View style={[styles.sunbeamRay, { left: '34%', width: 44 }, beamStyle]} />
    </View>
  );
}

function CueActionStage({ cue }: { cue: ActiveSceneCue }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: 2100,
      easing: Easing.out(Easing.cubic),
    });
  }, [cue.id, progress]);

  const flashStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const opacity = p < 0.2 ? (p / 0.2) * 0.34 : (1 - p) * 0.34;
    return { opacity };
  });

  const haloStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: (1 - p) * 0.85,
      transform: [{ scale: 0.35 + p * 2.2 }],
    };
  });

  const sheenStyle = useAnimatedStyle(() => ({
    opacity: progress.value < 0.85 ? 0.55 * (1 - progress.value) : 0,
    transform: [
      { translateX: -220 + progress.value * 640 },
      { rotate: '20deg' },
    ],
  }));

  const waveSurgeStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const opacity = p < 0.2 ? p / 0.2 : (1 - p) / 0.8;
    return {
      opacity: opacity * 0.78,
      transform: [
        { translateX: -120 + p * 240 },
        { translateY: Math.sin(p * Math.PI * 2) * -14 },
        { scaleY: 0.85 + Math.sin(p * Math.PI) * 0.55 },
      ],
    };
  });

  const bambooRiseStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const rise = p < 0.3 ? p / 0.3 : 1;
    const fade = p > 0.72 ? (1 - p) / 0.28 : 1;
    return {
      opacity: fade * 0.78,
      transform: [{ translateY: (1 - rise) * 190 }],
    };
  });

  const flashColor =
    cue.cueType === 'waves' || cue.cueType === 'water' || cue.cueType === 'rain'
      ? '#4CC9F0'
      : cue.cueType === 'mud'
      ? '#FF7A45'
      : cue.cueType === 'vines' || cue.cueType === 'bamboo'
      ? '#38B000'
      : '#FFD166';

  const cueParticles = Array.from({ length: 14 }, (_, idx) => idx);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Atmospheric color wash */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: flashColor },
          flashStyle,
        ]}
      />

      {/* Sweeping cinematic light sheen */}
      <Animated.View style={[styles.lightSheen, sheenStyle]} />

      {/* Center expanding magic / cheer / feather aura */}
      {(cue.cueType === 'magic' ||
        cue.cueType === 'stars' ||
        cue.cueType === 'feathers' ||
        cue.cueType === 'cheer' ||
        cue.cueType === 'salt') ? (
        <Animated.View
          style={[
            styles.cueHalo,
            { borderColor: flashColor },
            haloStyle,
          ]}
        />
      ) : null}

      {/* Rising bamboo stalks for bamboo cue */}
      {cue.cueType === 'bamboo' ? (
        <Animated.View style={[styles.bambooLayer, bambooRiseStyle]}>
          {[12, 26, 42, 58, 74, 88].map((leftPct, i) => (
            <View
              key={leftPct}
              style={[
                styles.bambooStalk,
                {
                  left: `${leftPct}%`,
                  height: `${52 + (i % 3) * 14}%`,
                  backgroundColor: i % 2 === 0 ? '#2D9A54' : '#47B868',
                },
              ]}
            />
          ))}
        </Animated.View>
      ) : null}

      {/* Rolling ocean surge for waves / water cue */}
      {(cue.cueType === 'waves' || cue.cueType === 'water') ? (
        <Animated.View style={[styles.waveSurgeBanner, waveSurgeStyle]} />
      ) : null}

      {/* 14 Choreographed particles tailored to cueType */}
      {cueParticles.map((idx) => (
        <CueBurstParticle key={idx} index={idx} cueType={cue.cueType} progress={progress} />
      ))}
    </View>
  );
}

function CueBurstParticle({
  index,
  cueType,
  progress,
}: {
  index: number;
  cueType: SceneCueType;
  progress: SharedValue<number>;
}) {
  const angle = (index / 14) * Math.PI * 2;
  const spread = 60 + (index % 4) * 34;

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const opacity = p < 0.15 ? p / 0.15 : Math.max(0, 1 - (p - 0.15) / 0.85);

    if (cueType === 'salt') {
      // Diagonal sparkling salt shower across frame
      const tx = -90 + (index % 7) * 32 + p * 95;
      const ty = -80 + Math.floor(index / 7) * 35 + p * 175;
      return {
        opacity,
        transform: [{ translateX: tx }, { translateY: ty }, { rotate: '45deg' }, { scale: 1.15 - p * 0.4 }],
      };
    }

    if (cueType === 'mud') {
      // Boiling amber mud bubbles rising from bottom
      const tx = -125 + index * 20 + Math.sin(p * Math.PI * 2 + index) * 8;
      const ty = 95 - p * (110 + (index % 3) * 45);
      return {
        opacity,
        transform: [{ translateX: tx }, { translateY: ty }, { scale: 0.6 + p * 0.9 }],
      };
    }

    if (cueType === 'rain') {
      const tx = -130 + index * 21 - p * 36;
      const ty = -110 + p * 230;
      return {
        opacity,
        transform: [{ translateX: tx }, { translateY: ty }, { rotate: '14deg' }],
      };
    }

    if (cueType === 'vines' || cueType === 'bamboo') {
      const tx = Math.cos(angle) * spread * p * 1.15;
      const ty = 50 - Math.abs(Math.sin(angle)) * (110 + (index % 3) * 30) * p;
      return {
        opacity,
        transform: [{ translateX: tx }, { translateY: ty }, { rotate: `${index * 36 + p * 160}deg` }],
      };
    }

    if (cueType === 'feathers') {
      // Grand golden-red feathers fanning upward
      const tx = Math.cos(angle) * (85 + (index % 3) * 30) * p;
      const ty = Math.sin(angle) * 60 * p - p * 45;
      return {
        opacity,
        transform: [{ translateX: tx }, { translateY: ty }, { rotate: `${(index - 7) * 14 + p * 40}deg` }, { scale: 0.8 + p * 0.5 }],
      };
    }

    // magic / stars / waves / water / cheer radial burst
    const tx = Math.cos(angle) * spread * p * 1.2;
    const ty = Math.sin(angle) * spread * p * 1.05 - (cueType === 'waves' || cueType === 'water' ? 20 * p : 0);
    return {
      opacity,
      transform: [{ translateX: tx }, { translateY: ty }, { rotate: `${p * 180}deg` }, { scale: 1.25 - p * 0.5 }],
    };
  });

  const palette: Record<SceneCueType, string[]> = {
    salt: ['#FFFFFF', '#FFF8DC', '#FFE58F'],
    waves: ['#FFFFFF', '#80EDFF', '#38BDF8'],
    water: ['#FFFFFF', '#A5F3FC', '#22D3EE'],
    mud: ['#FF7A45', '#FF9F43', '#FFD166'],
    vines: ['#40C057', '#8CE99A', '#2F9E44'],
    bamboo: ['#51CF66', '#A9E34B', '#2B8A3E'],
    rain: ['#E0F2FE', '#7DD3FC', '#BAE6FD'],
    feathers: ['#FFD166', '#FF7A45', '#FFB800'],
    cheer: ['#FFD166', '#FF8759', '#38D9A9'],
    stars: ['#FFF7D6', '#FFD166', '#FFFFFF'],
    magic: ['#FFD166', '#FFF3B0', '#FF9F43'],
  };

  const color = palette[cueType][index % 3];
  const isRain = cueType === 'rain';
  const isFeather = cueType === 'feathers';
  const isLeaf = cueType === 'vines' || cueType === 'bamboo';
  const isMud = cueType === 'mud';
  const size = isRain ? 26 : isFeather ? 18 : isMud ? 16 : 11;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.cueParticleCenter,
        {
          width: isRain ? 3 : isFeather ? 20 : size,
          height: isRain ? size : isFeather ? 9 : size,
          borderRadius: isLeaf ? 2 : isMud || isFeather ? size : 3,
          borderTopLeftRadius: isLeaf ? size : undefined,
          borderBottomRightRadius: isLeaf ? size : undefined,
          backgroundColor: isMud ? 'rgba(255, 140, 50, 0.45)' : color,
          borderWidth: isMud ? 2.5 : 0,
          borderColor: isMud ? color : 'transparent',
        },
        animStyle,
      ]}
    />
  );
}

export function LivingSceneCanvas({
  pageId,
  artworkKey,
  imageOverride,
  imageUrl,
  cueImageOverride,
  cueImageUrl,
  isCueMorphed = false,
  ambientTheme,
  cameraPreset,
  sceneActor,
  isNarrating,
  activeCue,
}: LivingSceneCanvasProps) {
  const camProgress = useSharedValue(0);
  const pageEnterOpacity = useSharedValue(1);
  const morphOpacity = useSharedValue(0);
  const cueZoom = useSharedValue(1);
  const cueShakeX = useSharedValue(0);
  const cueBounceY = useSharedValue(0);

  // Smooth fade-in on page change & reset mid-sentence morph
  useEffect(() => {
    pageEnterOpacity.value = 0.25;
    pageEnterOpacity.value = withTiming(1, {
      duration: 420,
      easing: Easing.out(Easing.quad),
    });
    morphOpacity.value = 0;
  }, [pageId, pageEnterOpacity, morphOpacity]);

  // Mid-sentence scene morph when narrator reaches the climax keyword!
  useEffect(() => {
    morphOpacity.value = withTiming(isCueMorphed ? 1 : 0, {
      duration: 650,
      easing: Easing.inOut(Easing.cubic),
    });
  }, [isCueMorphed, morphOpacity]);

  const morphLayerStyle = useAnimatedStyle(() => ({
    opacity: morphOpacity.value,
  }));

  // Continuous living camera motion (Ken Burns pan/zoom/sway)
  useEffect(() => {
    camProgress.value = 0;
    const baseDuration =
      cameraPreset === 'gentle-sway'
        ? 5400
        : cameraPreset === 'float'
        ? 6400
        : cameraPreset === 'dramatic-zoom'
        ? 6800
        : 8600;
    const speedFactor = isNarrating ? 0.85 : 1.0;

    camProgress.value = withRepeat(
      withTiming(1, {
        duration: Math.round(baseDuration * speedFactor),
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true
    );
    return () => cancelAnimation(camProgress);
  }, [camProgress, cameraPreset, pageId, isNarrating]);

  // Dynamic camera choreography when a spoken keyword cue triggers
  useEffect(() => {
    if (!activeCue) return;
    const t = activeCue.cueType;

    if (t === 'mud') {
      cueShakeX.value = withSequence(
        withTiming(-7, { duration: 45 }),
        withTiming(7, { duration: 55 }),
        withTiming(-5, { duration: 50 }),
        withTiming(5, { duration: 50 }),
        withTiming(0, { duration: 60 })
      );
      cueZoom.value = withSequence(
        withTiming(1.04, { duration: 220 }),
        withTiming(1, { duration: 500 })
      );
      return;
    }

    if (t === 'waves' || t === 'water') {
      cueShakeX.value = withSequence(
        withTiming(-9, { duration: 160, easing: Easing.inOut(Easing.sin) }),
        withTiming(9, { duration: 220, easing: Easing.inOut(Easing.sin) }),
        withTiming(-5, { duration: 180, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 180 })
      );
      cueZoom.value = withSequence(
        withTiming(1.045, { duration: 240 }),
        withTiming(1, { duration: 550 })
      );
      return;
    }

    if (t === 'cheer' || t === 'vines' || t === 'bamboo') {
      cueBounceY.value = withSequence(
        withTiming(-8, { duration: 140 }),
        withSpring(0, { damping: 8, stiffness: 220 })
      );
      cueZoom.value = withSequence(
        withTiming(1.05, { duration: 180 }),
        withSpring(1, { damping: 12, stiffness: 180 })
      );
      return;
    }

    // magic, salt, feathers, stars, rain -> luminous cinematic push-in
    cueZoom.value = withSequence(
      withTiming(1.055, { duration: 260, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 680, easing: Easing.inOut(Easing.quad) })
    );
  }, [activeCue, cueZoom, cueShakeX, cueBounceY]);

  const cameraStyle = useAnimatedStyle(() => {
    const p = camProgress.value;
    let scale = 1.07;
    let tx = 0;
    let ty = 0;
    let rot = 0;

    switch (cameraPreset) {
      case 'pan-right':
        scale = 1.12;
        tx = -14 + p * 28;
        ty = -3 + p * 6;
        break;
      case 'pan-left':
        scale = 1.12;
        tx = 14 - p * 28;
        ty = 3 - p * 6;
        break;
      case 'float':
        scale = 1.07 + p * 0.05;
        ty = -7 + p * 14;
        break;
      case 'dramatic-zoom':
        scale = 1.05 + p * 0.11;
        ty = -4 * p;
        break;
      case 'gentle-sway':
        scale = 1.11;
        tx = -9 + p * 18;
        rot = -1.1 + p * 2.2;
        break;
      default: // zoom-in
        scale = 1.04 + p * 0.09;
        ty = 3 - p * 6;
        break;
    }

    return {
      opacity: pageEnterOpacity.value,
      transform: [
        { translateX: tx + cueShakeX.value },
        { translateY: ty + cueBounceY.value },
        { scale: scale * cueZoom.value },
        { rotate: `${rot}deg` },
      ],
    };
  });

  const particles = AMBIENT_SPECS[ambientTheme] ?? AMBIENT_SPECS.sparkles;

  return (
    <View style={styles.root}>
      {/* Layer 1: Living Ken Burns Artwork + Mid-Sentence Scene Morph */}
      <Animated.View style={[styles.cameraFrame, cameraStyle]}>
        <StoryArtwork
          artworkKey={artworkKey}
          imageOverride={imageOverride}
          imageUrl={imageUrl}
          style={styles.artworkFill}
          size="lg"
        />
        {cueImageOverride || cueImageUrl ? (
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, morphLayerStyle]}
          >
            <StoryArtwork
              artworkKey={artworkKey}
              imageOverride={cueImageOverride}
              imageUrl={cueImageUrl}
              style={styles.artworkFill}
              size="lg"
            />
          </Animated.View>
        ) : null}
      </Animated.View>

      {/* Layer 2: Continuous Atmospheric Effects */}
      {ambientTheme === 'sunbeams' ? <SunbeamOverlay /> : null}
      {ambientTheme === 'river' || ambientTheme === 'waves' ? (
        <WaterWaveRibbons intense={ambientTheme === 'waves'} />
      ) : null}

      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {particles.map((spec) => (
          <AmbientParticle
            key={`${ambientTheme}-${spec.id}`}
            spec={spec}
            theme={ambientTheme}
          />
        ))}
      </View>

      {/* Layer 3: Real Articulated Moving Foreground Actors */}
      {sceneActor ? (
        <AnimatedSceneActors
          actorType={sceneActor}
          boostSignal={activeCue?.id ?? 0}
        />
      ) : null}

      {/* Layer 4: Word-Synced Action Cue Spectacle */}
      {activeCue ? <CueActionStage key={activeCue.id} cue={activeCue} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#1E2246',
  },
  cameraFrame: {
    width: '100%',
    height: '100%',
  },
  artworkFill: {
    width: '100%',
    height: '100%',
  },
  particleBase: {
    position: 'absolute',
  },
  sunbeamRay: {
    position: 'absolute',
    top: '-25%',
    width: 68,
    height: '150%',
    backgroundColor: '#FFF3B0',
    borderRadius: 40,
  },
  waveRibbon: {
    position: 'absolute',
    left: '-18%',
    width: '136%',
    borderRadius: 999,
  },
  lightSheen: {
    position: 'absolute',
    top: '-30%',
    left: 0,
    width: 86,
    height: '165%',
    backgroundColor: 'rgba(255, 250, 224, 0.72)',
  },
  cueHalo: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 110,
    height: 110,
    marginLeft: -55,
    marginTop: -55,
    borderRadius: 55,
    borderWidth: 3.5,
  },
  bambooLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
  },
  bambooStalk: {
    position: 'absolute',
    bottom: -10,
    width: 14,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderLeftWidth: 2,
    borderColor: '#A9E34B',
  },
  waveSurgeBanner: {
    position: 'absolute',
    bottom: -14,
    left: '-25%',
    width: '150%',
    height: '38%',
    borderTopLeftRadius: 180,
    borderTopRightRadius: 180,
    backgroundColor: 'rgba(56, 189, 248, 0.45)',
    borderTopWidth: 4,
    borderColor: 'rgba(224, 247, 255, 0.85)',
  },
  cueParticleCenter: {
    position: 'absolute',
    top: '50%',
    left: '50%',
  },
});
