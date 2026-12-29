import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';

import { Icon, type AppIcon } from '@/components/icon';
import { mixHex } from '@/components/liquid/palette';

const SHAPE = 'M16 1.5 C19.5 7.5 28 14.5 28 23 A12 12 0 0 1 4 23 C4 14.5 12.5 7.5 16 1.5 Z';

/** A glass water drop holding a small icon. */
export function Droplet({
  icon,
  color,
  size = 32,
}: {
  icon: AppIcon;
  color: string;
  size?: number;
}) {
  // SVG gradient ids are document-wide on web, so each drop needs its own.
  const id = `drop-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  return (
    <View style={{ width: size, height: size * 1.15 }}>
      <Svg width={size} height={size * 1.15} viewBox="0 0 32 36.8">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={mixHex(color, '#FFFFFF', 0.35)} />
            <Stop offset="0.55" stopColor={mixHex(color, '#04120D', 0.35)} />
            <Stop offset="1" stopColor={color} />
          </LinearGradient>
        </Defs>
        <Path
          d={SHAPE}
          fill={`url(#${id})`}
          stroke={mixHex(color, '#FFFFFF', 0.55)}
          strokeWidth={1.2}
        />
        <Ellipse
          cx={10.5}
          cy={18.5}
          rx={1.8}
          ry={4.2}
          fill="#FFFFFF"
          opacity={0.6}
          transform="rotate(24 10.5 18.5)"
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.icon, { paddingTop: size * 0.28 }]}>
        <Icon name={icon} size={size * 0.42} color="#FFFFFF" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
