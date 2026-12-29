import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LazyLiquidCanvas, LazyWaterCanvas } from '@/components/liquid/lazy-canvas';
import { BLEED, type LiquidPalette, type WaterVariant } from '@/components/liquid/types';
import { linearGradient, withAlpha } from '@/lib/style';

/** Phones cap how large one canvas can be, so very tall lists use the plain version. */
const MAX_HEIGHT = 1100;

/**
 * Liquid glass that fills its parent. Put it first inside any view: it measures itself, sits
 * behind the content and never catches touches. The parent must not clip its overflow, or the
 * glow around the edge is cut off.
 */
export function LiquidSurface({
  palette,
  orb,
  radius = 28,
  seed = 1,
  wave = 1.2,
  bubbles = false,
}: {
  palette: LiquidPalette;
  /** Distance from the right and top edges is the orb's own radius. */
  orb?: { radius: number; deep: string; light: string };
  radius?: number;
  seed?: number;
  wave?: number;
  bubbles?: boolean;
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.passive]}
      onLayout={(e) => {
        const next = e.nativeEvent.layout;
        setSize((s) =>
          Math.abs(s.width - next.width) < 0.5 && Math.abs(s.height - next.height) < 0.5
            ? s
            : { width: next.width, height: next.height },
        );
      }}>
      {height > MAX_HEIGHT ? (
        <PlainGlass palette={palette} radius={radius} />
      ) : (
        width > 0 &&
        height > 0 && (
          <View style={styles.bleed}>
            <LazyLiquidCanvas
              width={width}
              height={height}
              palette={palette}
              orb={orb && { ...orb, x: width - orb.radius, y: orb.radius }}
              seed={seed}
              radius={radius}
              wave={wave}
              bubbles={bubbles}
            />
          </View>
        )
      )}
    </View>
  );
}

function PlainGlass({ palette, radius }: { palette: LiquidPalette; radius: number }) {
  const opacity = palette.opacity ?? 0.95;
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: radius,
          borderWidth: 1.2,
          borderColor: withAlpha(palette.rim, 0.65),
          boxShadow: `inset 0 0 14px ${withAlpha(palette.rim, 0.16)}`,
        },
        linearGradient(withAlpha(palette.top, opacity), withAlpha(palette.bottom, opacity), 180),
      ]}
    />
  );
}

/** Still water filling the screen behind everything. */
export function Water({ variant }: { variant: WaterVariant }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [from, to] = WATER_FALLBACK[variant];
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.passive, linearGradient(from, to, 180)]}
      onLayout={(e) =>
        setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })
      }>
      {size.width > 0 && size.height > 0 && (
        <LazyWaterCanvas width={size.width} height={size.height} variant={variant} />
      )}
    </View>
  );
}

const WATER_FALLBACK: Record<WaterVariant, [string, string]> = {
  deep: ['#1B4F3B', '#050E0C'],
  calm: ['#212B66', '#060A1A'],
  pale: ['#C9E8D9', '#E8F5F0'],
};

const styles = StyleSheet.create({
  passive: {
    pointerEvents: 'none',
  },
  bleed: {
    position: 'absolute',
    top: -BLEED,
    left: -BLEED,
    right: -BLEED,
    bottom: -BLEED,
  },
});
