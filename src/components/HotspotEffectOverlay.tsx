import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { COLORS } from '@/constants/theme';
import type { HotspotEffectType } from '@/types/models';

export interface HotspotBurst {
  id: number;
  xPercent: number;
  yPercent: number;
  effectType: HotspotEffectType;
  badgeColor: 'gold' | 'teal' | 'orange';
}

interface HotspotEffectOverlayProps {
  bursts: HotspotBurst[];
}

interface EffectTheme {
  ringColor: string;
  flashColor: string;
  particleColors: string[];
  icons: (keyof typeof MaterialIcons.glyphMap)[];
}

const EFFECT_THEMES: Record<HotspotEffectType, EffectTheme> = {
  magic: {
    ringColor: COLORS.goldenAccent,
    flashColor: '#FFD166',
    particleColors: ['#FFD166', '#FFF3B0', '#FF9F1C', '#FFFFFF'],
    icons: ['auto-awesome', 'star', 'flare', 'auto-awesome'],
  },
  water: {
    ringColor: '#48CAE4',
    flashColor: '#48CAE4',
    particleColors: ['#90E0EF', '#48CAE4', '#FFFFFF', '#1B8E83'],
    icons: ['water-drop', 'waves', 'water-drop', 'blur-on'],
  },
  salt: {
    ringColor: '#FFFFFF',
    flashColor: '#ADE8F4',
    particleColors: ['#FFFFFF', '#CAF0F8', '#FFD166', '#90E0EF'],
    icons: ['grain', 'auto-awesome', 'waves', 'grain'],
  },
  mud: {
    ringColor: '#FF7A45',
    flashColor: '#FF7A45',
    particleColors: ['#FF7A45', '#F4A261', '#FFD166', '#E76F51'],
    icons: ['bubble-chart', 'circle', 'whatshot', 'bubble-chart'],
  },
  cheer: {
    ringColor: '#80ED99',
    flashColor: '#FFD166',
    particleColors: ['#FFD166', '#80ED99', '#FF7A45', '#FFFFFF'],
    icons: ['music-note', 'graphic-eq', 'eco', 'auto-awesome'],
  },
};

interface ParticleSpec {
  dx: number;
  dy: number;
  size: number;
  delayMs: number;
  rotateDeg: number;
  iconIdx: number;
  colorIdx: number;
}

const PARTICLE_SPECS: Record<HotspotEffectType, ParticleSpec[]> = {
  magic: [
    { dx: 0, dy: -66, size: 18, delayMs: 0, rotateDeg: 60, iconIdx: 0, colorIdx: 0 },
    { dx: 48, dy: -46, size: 16, delayMs: 30, rotateDeg: 110, iconIdx: 1, colorIdx: 1 },
    { dx: 64, dy: 4, size: 15, delayMs: 50, rotateDeg: 90, iconIdx: 2, colorIdx: 2 },
    { dx: 42, dy: 50, size: 16, delayMs: 40, rotateDeg: 140, iconIdx: 3, colorIdx: 0 },
    { dx: -44, dy: -48, size: 16, delayMs: 20, rotateDeg: -95, iconIdx: 1, colorIdx: 3 },
    { dx: -66, dy: -2, size: 15, delayMs: 60, rotateDeg: -120, iconIdx: 2, colorIdx: 1 },
    { dx: -40, dy: 48, size: 16, delayMs: 45, rotateDeg: -75, iconIdx: 0, colorIdx: 2 },
    { dx: 12, dy: -82, size: 14, delayMs: 90, rotateDeg: 180, iconIdx: 1, colorIdx: 3 },
  ],
  water: [
    { dx: -42, dy: -56, size: 17, delayMs: 0, rotateDeg: -28, iconIdx: 0, colorIdx: 0 },
    { dx: 0, dy: -74, size: 19, delayMs: 25, rotateDeg: 0, iconIdx: 0, colorIdx: 2 },
    { dx: 42, dy: -54, size: 17, delayMs: 35, rotateDeg: 28, iconIdx: 0, colorIdx: 1 },
    { dx: -68, dy: -22, size: 16, delayMs: 55, rotateDeg: -35, iconIdx: 1, colorIdx: 1 },
    { dx: 68, dy: -22, size: 16, delayMs: 55, rotateDeg: 35, iconIdx: 1, colorIdx: 0 },
    { dx: -30, dy: 24, size: 14, delayMs: 70, rotateDeg: -15, iconIdx: 3, colorIdx: 3 },
    { dx: 30, dy: 24, size: 14, delayMs: 70, rotateDeg: 15, iconIdx: 3, colorIdx: 2 },
    { dx: 0, dy: -44, size: 18, delayMs: 90, rotateDeg: 0, iconIdx: 1, colorIdx: 2 },
  ],
  salt: [
    { dx: -52, dy: -36, size: 15, delayMs: 0, rotateDeg: 45, iconIdx: 0, colorIdx: 0 },
    { dx: -18, dy: -60, size: 16, delayMs: 20, rotateDeg: 90, iconIdx: 1, colorIdx: 2 },
    { dx: 24, dy: -58, size: 16, delayMs: 30, rotateDeg: -60, iconIdx: 0, colorIdx: 1 },
    { dx: 58, dy: -30, size: 15, delayMs: 40, rotateDeg: 75, iconIdx: 1, colorIdx: 0 },
    { dx: -44, dy: 32, size: 17, delayMs: 90, rotateDeg: 0, iconIdx: 2, colorIdx: 3 },
    { dx: 44, dy: 32, size: 17, delayMs: 90, rotateDeg: 0, iconIdx: 2, colorIdx: 1 },
    { dx: 0, dy: 44, size: 18, delayMs: 120, rotateDeg: 0, iconIdx: 2, colorIdx: 0 },
    { dx: -4, dy: -26, size: 14, delayMs: 65, rotateDeg: 120, iconIdx: 3, colorIdx: 2 },
  ],
  mud: [
    { dx: -36, dy: -58, size: 18, delayMs: 0, rotateDeg: 20, iconIdx: 1, colorIdx: 0 },
    { dx: 4, dy: -76, size: 20, delayMs: 40, rotateDeg: -15, iconIdx: 0, colorIdx: 1 },
    { dx: 38, dy: -52, size: 17, delayMs: 20, rotateDeg: 30, iconIdx: 2, colorIdx: 2 },
    { dx: -56, dy: -26, size: 15, delayMs: 65, rotateDeg: -25, iconIdx: 1, colorIdx: 3 },
    { dx: 54, dy: -24, size: 15, delayMs: 80, rotateDeg: 25, iconIdx: 1, colorIdx: 0 },
    { dx: -18, dy: -42, size: 16, delayMs: 100, rotateDeg: 10, iconIdx: 3, colorIdx: 2 },
    { dx: 22, dy: -40, size: 16, delayMs: 110, rotateDeg: -10, iconIdx: 2, colorIdx: 1 },
    { dx: 0, dy: -92, size: 14, delayMs: 130, rotateDeg: 0, iconIdx: 1, colorIdx: 2 },
  ],
  cheer: [
    { dx: -48, dy: -54, size: 18, delayMs: 0, rotateDeg: -22, iconIdx: 0, colorIdx: 0 },
    { dx: 0, dy: -74, size: 20, delayMs: 25, rotateDeg: 15, iconIdx: 0, colorIdx: 1 },
    { dx: 48, dy: -52, size: 18, delayMs: 45, rotateDeg: 22, iconIdx: 1, colorIdx: 2 },
    { dx: -64, dy: -14, size: 16, delayMs: 35, rotateDeg: -45, iconIdx: 2, colorIdx: 1 },
    { dx: 64, dy: -14, size: 16, delayMs: 60, rotateDeg: 45, iconIdx: 3, colorIdx: 0 },
    { dx: -28, dy: 34, size: 15, delayMs: 75, rotateDeg: -15, iconIdx: 2, colorIdx: 3 },
    { dx: 30, dy: 34, size: 15, delayMs: 85, rotateDeg: 18, iconIdx: 3, colorIdx: 1 },
    { dx: -12, dy: -56, size: 15, delayMs: 105, rotateDeg: 0, iconIdx: 0, colorIdx: 3 },
  ],
};

function RippleRing({
  delayMs,
  color,
}: {
  delayMs: number;
  color: string;
}) {
  const scale = useSharedValue(0.35);
  const opacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withDelay(
      delayMs,
      withTiming(3.2, { duration: 680, easing: Easing.out(Easing.cubic) })
    );
    opacity.value = withDelay(
      delayMs,
      withSequence(
        withTiming(0.88, { duration: 90 }),
        withTiming(0, { duration: 590, easing: Easing.out(Easing.quad) })
      )
    );
  }, [delayMs, opacity, scale]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.rippleRing,
        { borderColor: color },
        animStyle,
      ]}
    />
  );
}

function BurstParticle({
  spec,
  iconName,
  color,
}: {
  spec: ParticleSpec;
  iconName: keyof typeof MaterialIcons.glyphMap;
  color: string;
}) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      spec.delayMs,
      withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) })
    );
    opacity.value = withDelay(
      spec.delayMs,
      withSequence(
        withTiming(1, { duration: 80 }),
        withDelay(320, withTiming(0, { duration: 300 }))
      )
    );
  }, [opacity, progress, spec.delayMs]);

  const animStyle = useAnimatedStyle(() => {
    const t = progress.value;
    const scale = t < 0.35 ? 0.5 + t * 2.1 : 1.24 - (t - 0.35) * 0.65;
    return {
      opacity: opacity.value,
      transform: [
        { translateX: spec.dx * t },
        { translateY: spec.dy * t },
        { scale },
        { rotate: `${spec.rotateDeg * t}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.particleWrap, animStyle]}>
      <MaterialIcons name={iconName} size={spec.size} color={color} />
    </Animated.View>
  );
}

function SingleBurst({ burst }: { burst: HotspotBurst }) {
  const theme = EFFECT_THEMES[burst.effectType] ?? EFFECT_THEMES.magic;
  const specs = PARTICLE_SPECS[burst.effectType] ?? PARTICLE_SPECS.magic;
  const flashOpacity = useSharedValue(0);

  useEffect(() => {
    flashOpacity.value = withSequence(
      withTiming(0.22, { duration: 110, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 360, easing: Easing.out(Easing.quad) })
    );
  }, [flashOpacity]);

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.flashColor },
          flashStyle,
        ]}
      />
      <View
        style={[
          styles.anchor,
          { left: `${burst.xPercent}%`, top: `${burst.yPercent}%` },
        ]}
      >
        <RippleRing delayMs={0} color={theme.ringColor} />
        <RippleRing delayMs={110} color={theme.ringColor} />
        <RippleRing delayMs={220} color={theme.ringColor} />

        {specs.map((spec, idx) => (
          <BurstParticle
            key={`${burst.id}-p-${idx}`}
            spec={spec}
            iconName={theme.icons[spec.iconIdx % theme.icons.length]}
            color={theme.particleColors[spec.colorIdx % theme.particleColors.length]}
          />
        ))}
      </View>
    </View>
  );
}

export function HotspotEffectOverlay({ bursts }: HotspotEffectOverlayProps) {
  if (bursts.length === 0) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {bursts.map((b) => (
        <SingleBurst key={b.id} burst={b} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    width: 1,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rippleRing: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
  },
  particleWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
