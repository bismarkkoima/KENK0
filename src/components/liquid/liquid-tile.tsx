import { useState, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type AppIcon } from '@/components/icon';
import { LazyLiquidCanvas } from '@/components/liquid/lazy-canvas';
import { BLEED, type LiquidPalette } from '@/components/liquid/types';
import { ThemedText } from '@/components/themed-text';
import { useTileWidth } from '@/components/tiles';
import { Spacing } from '@/constants/theme';

/** A full-width dashboard tile made of liquid glass, with a glass orb in its top corner. */
export function LiquidTile({
  title,
  palette,
  orb,
  seed = 1,
  onPress,
  accessibilityLabel,
  children,
}: PropsWithChildren<{
  title: string;
  palette: LiquidPalette;
  orb: { icon: AppIcon; radius: number; deep: string; light: string; iconColor: string };
  seed?: number;
  onPress: () => void;
  accessibilityLabel?: string;
}>) {
  const { full } = useTileWidth();
  const [height, setHeight] = useState(0);
  const x = full - orb.radius;
  const y = orb.radius;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      onPress={onPress}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View
        style={[styles.tile, { width: full }]}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        <View style={styles.canvas} pointerEvents="none">
          {height > 0 && (
            <LazyLiquidCanvas
              width={full}
              height={height}
              palette={palette}
              orb={{ x, y, radius: orb.radius, deep: orb.deep, light: orb.light }}
              seed={seed}
            />
          )}
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.icon,
            { left: x - orb.radius, width: orb.radius * 2, height: orb.radius * 2 },
          ]}>
          <Icon name={orb.icon} size={orb.radius * 0.95} color={orb.iconColor} />
        </View>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {children}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    padding: Spacing.three + 6,
    gap: Spacing.two,
  },
  canvas: {
    position: 'absolute',
    top: -BLEED,
    left: -BLEED,
    right: -BLEED,
    bottom: -BLEED,
  },
  icon: {
    position: 'absolute',
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#F2FAFF',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: 600,
    maxWidth: '65%',
  },
});
