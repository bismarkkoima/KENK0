import { Platform, type ViewStyle } from 'react-native';

/**
 * CSS gradient backgrounds. React Native renders these natively via
 * `experimental_backgroundImage`; react-native-web needs the standard property.
 */
export function backgroundImage(css: string): ViewStyle {
  return (
    Platform.OS === 'web' ? { backgroundImage: css } : { experimental_backgroundImage: css }
  ) as ViewStyle;
}

export function linearGradient(from: string, to: string, angle = 135): ViewStyle {
  return backgroundImage(`linear-gradient(${angle}deg, ${from}, ${to})`);
}

/** A soft round glow that fades to transparent at its edge. */
export function radialGlow(color: string): ViewStyle {
  return backgroundImage(`radial-gradient(circle at center, ${color} 0%, transparent 70%)`);
}

/** Small glass controls (chips, round buttons, bars): cheap enough to use by the dozen. */
export function glassControl(dark: boolean): ViewStyle {
  return {
    ...(dark
      ? linearGradient('rgba(190,235,215,0.22)', 'rgba(120,170,150,0.08)', 180)
      : linearGradient('rgba(255,255,255,0.95)', 'rgba(214,234,224,0.75)', 180)),
    borderWidth: 1,
    borderColor: dark ? 'rgba(190,235,215,0.30)' : 'rgba(70,130,105,0.28)',
    boxShadow: dark
      ? 'inset 0 1px 2px rgba(255,255,255,0.32), inset 0 -3px 6px rgba(0,0,0,0.25)'
      : 'inset 0 1px 2px rgba(255,255,255,0.9), 0 2px 6px rgba(20,70,50,0.10)',
  };
}

/** `#RRGGBB` → `rgba(r,g,b,alpha)`. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
