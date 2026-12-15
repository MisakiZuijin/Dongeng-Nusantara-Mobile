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
  withTiming,
} from 'react-native-reanimated';
import type { SceneActorType } from '@/types/models';

interface AnimatedSceneActorsProps {
  actorType: SceneActorType;
  boostSignal: number;
}

// 1. Articulated Songbirds gliding & flapping wings
function MorningBirdsActor() {
  const flyA = useSharedValue(0);
  const flyB = useSharedValue(0);
  const flap = useSharedValue(0);

  useEffect(() => {
    flyA.value = withRepeat(
      withTiming(1, { duration: 7500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    flyB.value = withDelay(
      1400,
      withRepeat(
        withTiming(1, { duration: 8600, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      )
    );
    flap.value = withRepeat(
      withTiming(1, { duration: 320, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => {
      cancelAnimation(flyA);
      cancelAnimation(flyB);
      cancelAnimation(flap);
    };
  }, [flyA, flyB, flap]);

  const birdAStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -30 + flyA.value * 260 },
      { translateY: Math.sin(flyA.value * Math.PI * 2) * 14 },
    ],
  }));

  const birdBStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: 250 - flyB.value * 240 },
      { translateY: Math.sin(flyB.value * Math.PI * 2) * -12 },
      { scaleX: -1 },
    ],
  }));

  const leftWingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-26 + flap.value * 48}deg` }],
  }));

  const rightWingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${26 - flap.value * 48}deg` }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.birdWrap, { top: '19%', left: '8%' }, birdAStyle]}>
        <Animated.View style={[styles.birdWingLeft, leftWingStyle]} />
        <View style={styles.birdBody} />
        <Animated.View style={[styles.birdWingRight, rightWingStyle]} />
      </Animated.View>

      <Animated.View style={[styles.birdWrap, { top: '28%', left: '16%', opacity: 0.85 }, birdBStyle]}>
        <Animated.View style={[styles.birdWingLeft, leftWingStyle]} />
        <View style={[styles.birdBody, { backgroundColor: '#FFD166' }]} />
        <Animated.View style={[styles.birdWingRight, rightWingStyle]} />
      </Animated.View>
    </View>
  );
}

// 2. Glowing Rotating Aura for Golden Cucumber / Magic Gourd
function GlowingAuraActor({ color, secondary }: { color: string; secondary: string }) {
  const spin = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    spin.value = withRepeat(
      withTiming(360, { duration: 14000, easing: Easing.linear }),
      -1,
      false
    );
    pulse.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => {
      cancelAnimation(spin);
      cancelAnimation(pulse);
    };
  }, [spin, pulse]);

  const rayStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + pulse.value * 0.35,
    transform: [{ rotate: `${spin.value}deg` }, { scale: 0.9 + pulse.value * 0.24 }],
  }));

  const coreStyle = useAnimatedStyle(() => ({
    opacity: 0.32 + pulse.value * 0.42,
    transform: [{ scale: 0.88 + pulse.value * 0.26 }],
  }));

  return (
    <View style={styles.centerStage} pointerEvents="none">
      <Animated.View style={[styles.sunburstRing, rayStyle]}>
        {[0, 45, 90, 135].map((deg) => (
          <View
            key={deg}
            style={[
              styles.sunburstBar,
              { backgroundColor: color, transform: [{ rotate: `${deg}deg` }] },
            ]}
          />
        ))}
      </Animated.View>
      <Animated.View
        style={[
          styles.magicCoreGlow,
          { borderColor: secondary, backgroundColor: `${color}33` },
          coreStyle,
        ]}
      />
    </View>
  );
}

// 3. Four Floating Glowing Magic Bundles (Timun Mas Hal 4)
function MagicBundlesActor() {
  const bob = useSharedValue(0);

  useEffect(() => {
    bob.value = withRepeat(
      withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => cancelAnimation(bob);
  }, [bob]);

  const bundles = [
    { leftPct: 18, topPct: 68, color: '#52B788', delayShift: 0 },
    { leftPct: 38, topPct: 74, color: '#FFD166', delayShift: 1.5 },
    { leftPct: 58, topPct: 74, color: '#72EFDD', delayShift: 3.0 },
    { leftPct: 78, topPct: 68, color: '#FF7A45', delayShift: 4.5 },
  ];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {bundles.map((b, idx) => (
        <BundleOrb key={idx} leftPct={b.leftPct} topPct={b.topPct} color={b.color} phase={b.delayShift} bob={bob} />
      ))}
    </View>
  );
}

function BundleOrb({
  leftPct,
  topPct,
  color,
  phase,
  bob,
}: {
  leftPct: number;
  topPct: number;
  color: string;
  phase: number;
  bob: SharedValue<number>;
}) {
  const animStyle = useAnimatedStyle(() => {
    const wave = Math.sin(bob.value * Math.PI * 2 + phase);
    return {
      opacity: 0.72 + wave * 0.22,
      transform: [{ translateY: wave * -9 }, { scale: 0.94 + wave * 0.1 }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.bundleOuter,
        { left: `${leftPct}%`, top: `${topPct}%`, borderColor: color },
        animStyle,
      ]}
    >
      <View style={[styles.bundleKnot, { backgroundColor: color }]} />
      <View style={[styles.bundlePouch, { backgroundColor: color }]} />
    </Animated.View>
  );
}

// 4. Growing Curling Cucumber Vines with Blooming Yellow Blossoms (Timun Mas Hal 6)
function GrowingVinesActor({ boostSignal }: { boostSignal: number }) {
  const sway = useSharedValue(0);
  const grow = useSharedValue(0.65);

  useEffect(() => {
    sway.value = withRepeat(
      withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    grow.value = withTiming(1, { duration: 1800, easing: Easing.out(Easing.cubic) });
    return () => cancelAnimation(sway);
  }, [sway, grow]);

  useEffect(() => {
    if (boostSignal === 0) return;
    grow.value = withSequence(
      withTiming(1.24, { duration: 500, easing: Easing.out(Easing.back(1.4)) }),
      withTiming(1.04, { duration: 700 })
    );
  }, [boostSignal, grow]);

  const vineLeftStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleY: grow.value },
      { rotate: `${-8 + sway.value * 14}deg` },
    ],
  }));

  const vineRightStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleY: grow.value },
      { rotate: `${8 - sway.value * 14}deg` },
    ],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {[8, 22, 38].map((leftPct, i) => (
        <Animated.View
          key={`vl-${leftPct}`}
          style={[
            styles.vineStem,
            {
              left: `${leftPct}%`,
              height: 95 + i * 24,
              backgroundColor: i % 2 === 0 ? '#2D9A54' : '#40C057',
            },
            vineLeftStyle,
          ]}
        >
          <View style={[styles.vineLeaf, { top: 18, left: -12 }]} />
          <View style={[styles.vineLeaf, { top: 48, right: -12, transform: [{ scaleX: -1 }] }]} />
          <View style={styles.vineBlossom} />
        </Animated.View>
      ))}

      {[62, 78, 90].map((leftPct, i) => (
        <Animated.View
          key={`vr-${leftPct}`}
          style={[
            styles.vineStem,
            {
              left: `${leftPct}%`,
              height: 118 - i * 16,
              backgroundColor: i % 2 === 0 ? '#37B24D' : '#2B8A3E',
            },
            vineRightStyle,
          ]}
        >
          <View style={[styles.vineLeaf, { top: 22, right: -12, transform: [{ scaleX: -1 }] }]} />
          <View style={[styles.vineLeaf, { top: 56, left: -12 }]} />
          <View style={styles.vineBlossom} />
        </Animated.View>
      ))}
    </View>
  );
}

// 5. Rising Segmented Emerald Bamboo Stalks Swaying in the Breeze (Timun Mas Hal 7)
function SwayingBambooActor({ boostSignal }: { boostSignal: number }) {
  const sway = useSharedValue(0);
  const rise = useSharedValue(110);

  useEffect(() => {
    rise.value = withTiming(0, { duration: 1100, easing: Easing.out(Easing.cubic) });
    sway.value = withRepeat(
      withTiming(1, { duration: 2900, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => cancelAnimation(sway);
  }, [sway, rise]);

  useEffect(() => {
    if (boostSignal === 0) return;
    rise.value = withSequence(
      withTiming(-28, { duration: 350, easing: Easing.out(Easing.back(1.5)) }),
      withTiming(-10, { duration: 600 })
    );
  }, [boostSignal, rise]);

  const stalks = [
    { leftPct: 6, heightPct: 58, color: '#2F9E44', lean: -3 },
    { leftPct: 16, heightPct: 68, color: '#40C057', lean: 2 },
    { leftPct: 74, heightPct: 66, color: '#2B8A3E', lean: -2 },
    { leftPct: 84, heightPct: 74, color: '#51CF66', lean: 3 },
    { leftPct: 92, heightPct: 56, color: '#37B24D', lean: -2 },
  ];

  const groupStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: rise.value },
      { rotate: `${-2.5 + sway.value * 5}deg` },
    ],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, groupStyle]} pointerEvents="none">
      {stalks.map((st) => (
        <View
          key={st.leftPct}
          style={[
            styles.bambooPole,
            {
              left: `${st.leftPct}%`,
              height: `${st.heightPct}%`,
              backgroundColor: st.color,
              transform: [{ rotate: `${st.lean}deg` }],
            },
          ]}
        >
          <View style={[styles.bambooNode, { top: '24%' }]} />
          <View style={[styles.bambooNode, { top: '52%' }]} />
          <View style={[styles.bambooNode, { top: '78%' }]} />
          <View style={[styles.bambooLeafCluster, { top: '14%', left: -14 }]} />
          <View style={[styles.bambooLeafCluster, { top: '38%', right: -14 }]} />
        </View>
      ))}
    </Animated.View>
  );
}

// 6. Three-Layer Undulating Ocean Waves (Timun Mas Hal 8 & Danau Toba Hal 8)
function OceanWavesActor({ boostSignal }: { boostSignal: number }) {
  const wave1 = useSharedValue(0);
  const wave2 = useSharedValue(0);
  const swell = useSharedValue(1);

  useEffect(() => {
    wave1.value = withRepeat(
      withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    wave2.value = withRepeat(
      withTiming(1, { duration: 3300, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => {
      cancelAnimation(wave1);
      cancelAnimation(wave2);
    };
  }, [wave1, wave2]);

  useEffect(() => {
    if (boostSignal === 0) return;
    swell.value = withSequence(
      withTiming(1.38, { duration: 420, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 950, easing: Easing.inOut(Easing.sin) })
    );
  }, [boostSignal, swell]);

  const backWave = useAnimatedStyle(() => ({
    transform: [
      { translateX: -36 + wave1.value * 72 },
      { translateY: Math.sin(wave1.value * Math.PI) * -10 },
      { scaleY: swell.value },
    ],
  }));

  const midWave = useAnimatedStyle(() => ({
    transform: [
      { translateX: 34 - wave2.value * 68 },
      { translateY: Math.sin(wave2.value * Math.PI) * -12 },
      { scaleY: swell.value },
    ],
  }));

  const frontWave = useAnimatedStyle(() => ({
    transform: [
      { translateX: -24 + wave1.value * 48 },
      { translateY: Math.cos(wave1.value * Math.PI) * -8 },
      { scaleY: swell.value },
    ],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.oceanWaveBack, backWave]} />
      <Animated.View style={[styles.oceanWaveMid, midWave]} />
      <Animated.View style={[styles.oceanWaveFront, frontWave]} />
    </View>
  );
}

// 7. Boiling Bubbling Mud Pool + Rising Steam (Timun Mas Hal 9 & Pesut Hal 3)
function BoilingMudActor({ boostSignal }: { boostSignal: number }) {
  const glow = useSharedValue(0);

  useEffect(() => {
    glow.value = withRepeat(
      withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => cancelAnimation(glow);
  }, [glow]);

  const poolStyle = useAnimatedStyle(() => ({
    opacity: 0.34 + glow.value * 0.24,
    transform: [{ scaleY: 0.94 + glow.value * 0.14 }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.mudPoolGlow, poolStyle]} />
      {[14, 30, 48, 66, 82].map((leftPct, idx) => (
        <MudBubble
          key={`${leftPct}-${boostSignal}`}
          leftPct={leftPct}
          delay={idx * 340}
          size={18 + (idx % 3) * 8}
        />
      ))}
    </View>
  );
}

function MudBubble({
  leftPct,
  delay,
  size,
}: {
  leftPct: number;
  delay: number;
  size: number;
}) {
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = 0;
    p.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 1850, easing: Easing.out(Easing.quad) }),
        -1,
        false
      )
    );
    return () => cancelAnimation(p);
  }, [p, delay]);

  const style = useAnimatedStyle(() => {
    const v = p.value;
    const opacity = v < 0.2 ? v / 0.2 : v > 0.75 ? (1 - v) / 0.25 : 0.85;
    return {
      opacity,
      transform: [{ translateY: -v * 72 }, { scale: 0.4 + v * 1.15 }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.mudBubbleOrb,
        { left: `${leftPct}%`, width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    />
  );
}

// 8. Hopping Water Ripples Across the River (Sang Kancil Hal 5–6)
function HoppingRiverActor() {
  const hop = useSharedValue(0);

  useEffect(() => {
    hop.value = withRepeat(
      withTiming(1, { duration: 3600, easing: Easing.linear }),
      -1,
      false
    );
    return () => cancelAnimation(hop);
  }, [hop]);

  const hopArcStyle = useAnimatedStyle(() => {
    const p = hop.value;
    const bounce = Math.abs(Math.sin(p * Math.PI * 4));
    const opacity = p < 0.1 ? p / 0.1 : p > 0.9 ? (1 - p) / 0.1 : 0.9;
    return {
      opacity,
      transform: [
        { translateX: -120 + p * 260 },
        { translateY: -bounce * 46 },
        { scale: 0.85 + bounce * 0.3 },
      ],
    };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.hopSparkWrap, hopArcStyle]}>
        <View style={styles.hopHalo} />
        <View style={styles.hopCore} />
      </Animated.View>
    </View>
  );
}

// 9. Leaping Golden Fish Arc + Water Ripples (Danau Toba Hal 1–3)
function GoldenFishActor() {
  const leap = useSharedValue(0);
  const wag = useSharedValue(0);

  useEffect(() => {
    leap.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
        withDelay(900, withTiming(0, { duration: 0 }))
      ),
      -1,
      false
    );
    wag.value = withRepeat(
      withTiming(1, { duration: 260, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => {
      cancelAnimation(leap);
      cancelAnimation(wag);
    };
  }, [leap, wag]);

  const fishStyle = useAnimatedStyle(() => {
    const p = leap.value;
    const arcY = Math.sin(p * Math.PI) * -96;
    const tx = -80 + p * 170;
    const rot = -38 + p * 76;
    const opacity = p < 0.12 ? p / 0.12 : p > 0.86 ? (1 - p) / 0.14 : 0.94;
    return {
      opacity,
      transform: [{ translateX: tx }, { translateY: arcY }, { rotate: `${rot}deg` }],
    };
  });

  const tailStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-18 + wag.value * 36}deg` }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.fishWrap, fishStyle]}>
        <Animated.View style={[styles.fishTail, tailStyle]} />
        <View style={styles.fishBody}>
          <View style={styles.fishEye} />
        </View>
      </Animated.View>
    </View>
  );
}

// 10. Drifting Rain Clouds + Ground Splash Rings (Danau Toba Hal 6–7)
function RainCloudsActor() {
  const drift = useSharedValue(0);
  const splash = useSharedValue(0);

  useEffect(() => {
    drift.value = withRepeat(
      withTiming(1, { duration: 7500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    splash.value = withRepeat(
      withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }),
      -1,
      false
    );
    return () => {
      cancelAnimation(drift);
      cancelAnimation(splash);
    };
  }, [drift, splash]);

  const cloudA = useAnimatedStyle(() => ({
    transform: [{ translateX: -24 + drift.value * 48 }],
  }));

  const cloudB = useAnimatedStyle(() => ({
    transform: [{ translateX: 22 - drift.value * 44 }],
  }));

  const splashStyle = useAnimatedStyle(() => ({
    opacity: (1 - splash.value) * 0.72,
    transform: [{ scaleX: 0.4 + splash.value * 1.4 }, { scaleY: 0.35 + splash.value * 0.6 }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.cloudShape, { top: '12%', left: '6%' }, cloudA]} />
      <Animated.View style={[styles.cloudShape, { top: '15%', right: '8%', width: 132 }, cloudB]} />
      {[20, 48, 76].map((leftPct) => (
        <Animated.View
          key={leftPct}
          style={[styles.rainSplashRing, { left: `${leftPct}%` }, splashStyle]}
        />
      ))}
    </View>
  );
}

// 11. Floating Woven Red-Gold Cloth Drifting Downstream (Bawang Merah Hal 2)
function FloatingClothActor() {
  const flow = useSharedValue(0);

  useEffect(() => {
    flow.value = withRepeat(
      withTiming(1, { duration: 5400, easing: Easing.linear }),
      -1,
      false
    );
    return () => cancelAnimation(flow);
  }, [flow]);

  const clothStyle = useAnimatedStyle(() => {
    const p = flow.value;
    const opacity = p < 0.14 ? p / 0.14 : p > 0.84 ? (1 - p) / 0.16 : 0.92;
    return {
      opacity,
      transform: [
        { translateX: -90 + p * 310 },
        { translateY: Math.sin(p * Math.PI * 3) * 10 },
        { rotate: `${-12 + Math.sin(p * Math.PI * 4) * 14}deg` },
      ],
    };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.songketCloth, clothStyle]}>
        <View style={styles.songketStripe} />
        <View style={[styles.songketStripe, { top: 10, backgroundColor: '#FFF3B0' }]} />
      </Animated.View>
    </View>
  );
}

// 12. Articulated Leaping Pesut Mahakam Dolphin + Water Fountain Spray (Pesut Hal 4–6)
function LeapingPesutActor() {
  const leap = useSharedValue(0);
  const tail = useSharedValue(0);

  useEffect(() => {
    leap.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
        withDelay(700, withTiming(0, { duration: 0 }))
      ),
      -1,
      false
    );
    tail.value = withRepeat(
      withTiming(1, { duration: 300, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => {
      cancelAnimation(leap);
      cancelAnimation(tail);
    };
  }, [leap, tail]);

  const pesutStyle = useAnimatedStyle(() => {
    const p = leap.value;
    const arcY = Math.sin(p * Math.PI) * -106;
    const tx = -95 + p * 210;
    const rot = -32 + p * 64;
    const opacity = p < 0.12 ? p / 0.12 : p > 0.86 ? (1 - p) / 0.14 : 0.96;
    return {
      opacity,
      transform: [{ translateX: tx }, { translateY: arcY }, { rotate: `${rot}deg` }],
    };
  });

  const sprayStyle = useAnimatedStyle(() => {
    const p = leap.value;
    const show = p > 0.28 && p < 0.75 ? Math.sin(((p - 0.28) / 0.47) * Math.PI) : 0;
    return {
      opacity: show * 0.9,
      transform: [{ scale: 0.6 + show * 0.8 }, { translateY: -show * 20 }],
    };
  });

  const flukeStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-15 + tail.value * 30}deg` }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <OceanWavesActor boostSignal={0} />
      <Animated.View style={[styles.pesutWrap, pesutStyle]}>
        {/* Sparkling water fountain arc */}
        <Animated.View style={[styles.pesutSprayWrap, sprayStyle]}>
          <View style={[styles.sprayDrop, { left: -8, top: -10 }]} />
          <View style={[styles.sprayDrop, { left: 0, top: -18, width: 7, height: 7 }]} />
          <View style={[styles.sprayDrop, { left: 9, top: -11 }]} />
        </Animated.View>
        <Animated.View style={[styles.pesutTail, flukeStyle]} />
        <View style={styles.pesutBody}>
          <View style={styles.pesutBelly} />
          <View style={styles.pesutEye} />
        </View>
      </Animated.View>
    </View>
  );
}

// 13. Swinging Bugis Golden Lanterns + Balancing Scales of Justice (Nene Mallomo)
function BugisLanternsActor() {
  const swing = useSharedValue(0);

  useEffect(() => {
    swing.value = withRepeat(
      withTiming(1, { duration: 3400, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => cancelAnimation(swing);
  }, [swing]);

  const lanternLeft = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-7 + swing.value * 14}deg` }],
  }));

  const lanternRight = useAnimatedStyle(() => ({
    transform: [{ rotate: `${7 - swing.value * 14}deg` }],
  }));

  const beamStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-5 + swing.value * 10}deg` }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.lanternWrap, { left: '12%' }, lanternLeft]}>
        <View style={styles.lanternCord} />
        <View style={styles.lanternOrb} />
      </Animated.View>

      <Animated.View style={[styles.lanternWrap, { right: '12%' }, lanternRight]}>
        <View style={styles.lanternCord} />
        <View style={styles.lanternOrb} />
      </Animated.View>

      {/* Luminous Golden Scales of Justice */}
      <View style={styles.scaleWrap}>
        <View style={styles.scalePillar} />
        <Animated.View style={[styles.scaleBeam, beamStyle]}>
          <View style={[styles.scalePan, { left: -4 }]} />
          <View style={[styles.scalePan, { right: -4 }]} />
        </Animated.View>
      </View>
    </View>
  );
}

// 14. Articulated Soaring Golden Cendrawasih Bird with Flapping Wings & Ribbon Plumes!
function FlyingCendrawasihActor() {
  const glide = useSharedValue(0);
  const flap = useSharedValue(0);

  useEffect(() => {
    glide.value = withRepeat(
      withTiming(1, { duration: 6800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    flap.value = withRepeat(
      withTiming(1, { duration: 420, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => {
      cancelAnimation(glide);
      cancelAnimation(flap);
    };
  }, [glide, flap]);

  const birdStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -55 + glide.value * 215 },
      { translateY: Math.sin(glide.value * Math.PI * 2) * -22 },
      { rotate: `${-6 + Math.cos(glide.value * Math.PI * 2) * 8}deg` },
    ],
  }));

  const wingTop = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-36 + flap.value * 64}deg` }],
  }));

  const wingBottom = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-14 + flap.value * 44}deg` }],
  }));

  const plumeStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-12 + flap.value * 22}deg` }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.cendrawasihWrap, birdStyle]}>
        {/* Flowing golden-crimson trailing plumes */}
        <Animated.View style={[styles.plumeGold, plumeStyle]} />
        <Animated.View style={[styles.plumeRed, plumeStyle]} />
        {/* Flapping emerald-gold wings */}
        <Animated.View style={[styles.cendWingBack, wingBottom]} />
        <Animated.View style={[styles.cendWingFront, wingTop]} />
        {/* Bird torso & golden head */}
        <View style={styles.cendBody}>
          <View style={styles.cendHead}>
            <View style={styles.cendBeak} />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

export function AnimatedSceneActors({
  actorType,
  boostSignal,
}: AnimatedSceneActorsProps) {
  switch (actorType) {
    case 'morning-birds':
      return <MorningBirdsActor />;
    case 'glowing-cucumber':
      return <GlowingAuraActor color="#FFD166" secondary="#FFF7D6" />;
    case 'magic-bundles':
      return <MagicBundlesActor />;
    case 'growing-vines':
      return <GrowingVinesActor boostSignal={boostSignal} />;
    case 'swaying-bamboo':
      return <SwayingBambooActor boostSignal={boostSignal} />;
    case 'ocean-waves':
      return <OceanWavesActor boostSignal={boostSignal} />;
    case 'boiling-mud':
      return <BoilingMudActor boostSignal={boostSignal} />;
    case 'hopping-river':
      return <HoppingRiverActor />;
    case 'golden-fish':
      return <GoldenFishActor />;
    case 'rain-clouds':
      return <RainCloudsActor />;
    case 'floating-cloth':
      return <FloatingClothActor />;
    case 'magic-gourd':
      return <GlowingAuraActor color="#FFB800" secondary="#FFE58F" />;
    case 'leaping-pesut':
      return <LeapingPesutActor />;
    case 'bugis-lanterns':
      return <BugisLanternsActor />;
    case 'flying-cendrawasih':
      return <FlyingCendrawasihActor />;
    case 'starry-celebration':
      return <GlowingAuraActor color="#FFE58F" secondary="#FFFFFF" />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  // Songbirds
  birdWrap: {
    position: 'absolute',
    width: 34,
    height: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  birdBody: {
    width: 12,
    height: 7,
    borderRadius: 5,
    backgroundColor: '#FFF7D6',
  },
  birdWingLeft: {
    width: 12,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#FFE082',
    marginRight: -3,
  },
  birdWingRight: {
    width: 12,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#FFE082',
    marginLeft: -3,
  },

  // Glowing Aura
  centerStage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunburstRing: {
    width: 170,
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunburstBar: {
    position: 'absolute',
    width: 165,
    height: 10,
    borderRadius: 5,
    opacity: 0.45,
  },
  magicCoreGlow: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 2.5,
  },

  // 4 Magic Bundles
  bundleOuter: {
    position: 'absolute',
    width: 34,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    backgroundColor: 'rgba(30, 34, 70, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bundleKnot: {
    width: 10,
    height: 6,
    borderRadius: 3,
    marginBottom: -2,
  },
  bundlePouch: {
    width: 20,
    height: 18,
    borderRadius: 10,
  },

  // Growing Vines
  vineStem: {
    position: 'absolute',
    bottom: -12,
    width: 9,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    opacity: 0.86,
  },
  vineLeaf: {
    position: 'absolute',
    width: 18,
    height: 11,
    backgroundColor: '#69DB7C',
    borderTopLeftRadius: 14,
    borderBottomRightRadius: 14,
  },
  vineBlossom: {
    position: 'absolute',
    top: -6,
    left: -3,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFD43B',
    borderWidth: 2,
    borderColor: '#FFF9DB',
  },

  // Bamboo Stalks
  bambooPole: {
    position: 'absolute',
    bottom: -18,
    width: 15,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderLeftWidth: 2,
    borderColor: '#B2F2BB',
    opacity: 0.84,
  },
  bambooNode: {
    position: 'absolute',
    left: -2,
    right: -2,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D8F5A2',
  },
  bambooLeafCluster: {
    position: 'absolute',
    width: 22,
    height: 9,
    backgroundColor: '#8CE99A',
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
  },

  // 3-Layer Ocean Waves
  oceanWaveBack: {
    position: 'absolute',
    bottom: '12%',
    left: '-22%',
    width: '144%',
    height: 46,
    borderTopLeftRadius: 120,
    borderTopRightRadius: 120,
    backgroundColor: 'rgba(14, 165, 233, 0.34)',
    borderTopWidth: 3,
    borderColor: 'rgba(186, 230, 253, 0.65)',
  },
  oceanWaveMid: {
    position: 'absolute',
    bottom: '3%',
    left: '-22%',
    width: '144%',
    height: 52,
    borderTopLeftRadius: 100,
    borderTopRightRadius: 100,
    backgroundColor: 'rgba(56, 189, 248, 0.38)',
    borderTopWidth: 3.5,
    borderColor: 'rgba(224, 247, 255, 0.8)',
  },
  oceanWaveFront: {
    position: 'absolute',
    bottom: -16,
    left: '-20%',
    width: '140%',
    height: 44,
    borderTopLeftRadius: 90,
    borderTopRightRadius: 90,
    backgroundColor: 'rgba(2, 132, 199, 0.42)',
    borderTopWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.88)',
  },

  // Boiling Mud
  mudPoolGlow: {
    position: 'absolute',
    bottom: -12,
    left: '-10%',
    width: '120%',
    height: '28%',
    borderTopLeftRadius: 90,
    borderTopRightRadius: 90,
    backgroundColor: '#E8590C',
  },
  mudBubbleOrb: {
    position: 'absolute',
    bottom: '10%',
    backgroundColor: 'rgba(255, 184, 77, 0.42)',
    borderWidth: 2.5,
    borderColor: '#FFD166',
  },

  // Hopping Kancil Arc
  hopSparkWrap: {
    position: 'absolute',
    bottom: '22%',
    left: '40%',
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hopHalo: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFD166',
    backgroundColor: 'rgba(255, 209, 102, 0.25)',
  },
  hopCore: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFF9DB',
  },

  // Leaping Golden Fish
  fishWrap: {
    position: 'absolute',
    bottom: '16%',
    left: '44%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  fishTail: {
    width: 16,
    height: 18,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    backgroundColor: '#FFB800',
    marginRight: -5,
  },
  fishBody: {
    width: 34,
    height: 20,
    borderRadius: 14,
    backgroundColor: '#FFD166',
    borderWidth: 2,
    borderColor: '#FFF9DB',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 7,
  },
  fishEye: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#1E2246',
  },

  // Rain Clouds
  cloudShape: {
    position: 'absolute',
    width: 118,
    height: 38,
    borderRadius: 24,
    backgroundColor: 'rgba(42, 54, 98, 0.56)',
    borderBottomWidth: 2,
    borderColor: 'rgba(186, 230, 253, 0.3)',
  },
  rainSplashRing: {
    position: 'absolute',
    bottom: '8%',
    width: 28,
    height: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(224, 247, 255, 0.8)',
  },

  // Floating Songket Cloth
  songketCloth: {
    position: 'absolute',
    bottom: '22%',
    left: '16%',
    width: 58,
    height: 22,
    borderRadius: 10,
    backgroundColor: '#D64550',
    borderWidth: 1.5,
    borderColor: '#FFD166',
    overflow: 'hidden',
  },
  songketStripe: {
    position: 'absolute',
    top: 4,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#FFD166',
  },

  // Leaping Pesut Mahakam
  pesutWrap: {
    position: 'absolute',
    bottom: '16%',
    left: '40%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  pesutSprayWrap: {
    position: 'absolute',
    top: -12,
    right: 6,
    width: 24,
    height: 24,
  },
  sprayDrop: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E0F7FF',
  },
  pesutTail: {
    width: 18,
    height: 16,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
    backgroundColor: '#6B8EAD',
    marginRight: -6,
  },
  pesutBody: {
    width: 48,
    height: 26,
    borderRadius: 16,
    borderTopRightRadius: 22,
    backgroundColor: '#8FB2D1',
    borderWidth: 2,
    borderColor: '#D6EEFF',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 9,
    overflow: 'hidden',
  },
  pesutBelly: {
    position: 'absolute',
    bottom: -6,
    left: 4,
    right: 4,
    height: 12,
    borderRadius: 8,
    backgroundColor: '#DCEEFF',
  },
  pesutEye: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#1E2246',
  },

  // Bugis Lanterns & Scales
  lanternWrap: {
    position: 'absolute',
    top: 42,
    alignItems: 'center',
  },
  lanternCord: {
    width: 2,
    height: 28,
    backgroundColor: '#FFD166',
  },
  lanternOrb: {
    width: 24,
    height: 28,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 209, 102, 0.85)',
    borderWidth: 2,
    borderColor: '#FFF7D6',
  },
  scaleWrap: {
    position: 'absolute',
    bottom: '16%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  scalePillar: {
    width: 4,
    height: 36,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 209, 102, 0.82)',
  },
  scaleBeam: {
    position: 'absolute',
    top: 4,
    width: 68,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFD166',
  },
  scalePan: {
    position: 'absolute',
    top: 6,
    width: 18,
    height: 10,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    borderWidth: 2,
    borderColor: '#FFF7D6',
    backgroundColor: 'rgba(255, 184, 0, 0.45)',
  },

  // Articulated Soaring Cendrawasih Bird
  cendrawasihWrap: {
    position: 'absolute',
    top: '24%',
    left: '16%',
    width: 96,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plumeGold: {
    position: 'absolute',
    left: -18,
    top: 24,
    width: 46,
    height: 6,
    borderRadius: 6,
    backgroundColor: '#FFD166',
  },
  plumeRed: {
    position: 'absolute',
    left: -12,
    top: 30,
    width: 38,
    height: 5,
    borderRadius: 5,
    backgroundColor: '#FF7A45',
  },
  cendWingBack: {
    position: 'absolute',
    top: 6,
    left: 26,
    width: 34,
    height: 14,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: '#1B8E83',
  },
  cendWingFront: {
    position: 'absolute',
    top: 10,
    left: 30,
    width: 38,
    height: 15,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: '#FFB800',
    borderWidth: 1.5,
    borderColor: '#FFF7D6',
  },
  cendBody: {
    width: 40,
    height: 16,
    borderRadius: 10,
    backgroundColor: '#FF7A45',
    borderWidth: 1.5,
    borderColor: '#FFD166',
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  cendHead: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFD166',
    marginRight: -5,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  cendBeak: {
    width: 7,
    height: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: '#1E2246',
    marginRight: -5,
  },
});
