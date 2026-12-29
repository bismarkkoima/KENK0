import type { LiquidPalette } from '@/components/liquid/types';

/** Blends two `#RRGGBB` colors; `t` = 0 gives `a`, 1 gives `b`. */
export function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1, 7), 16);
  const pb = parseInt(b.slice(1, 7), 16);
  const channel = (shift: number) => {
    const ca = (pa >> shift) & 255;
    const cb = (pb >> shift) & 255;
    return Math.round(ca + (cb - ca) * t);
  };
  const n = (channel(16) << 16) | (channel(8) << 8) | channel(0);
  return `#${n.toString(16).padStart(6, '0')}`;
}

/** Richly colored glass, for dashboard tiles. Darkened so white text has 4.5:1 contrast. */
export function tilePalette(color: string): LiquidPalette {
  return {
    top: mixHex(color, '#06251C', 0.24),
    bottom: mixHex(color, '#050B1C', 0.38),
    rim: mixHex(color, '#EAF8FF', 0.66),
  };
}

/** Clear glass for cards, optionally tinted by an accent. */
export function cardPalette(dark: boolean, accent?: string): LiquidPalette {
  if (dark) {
    return accent
      ? {
          top: mixHex(accent, '#0D1B16', 0.76),
          bottom: mixHex(accent, '#08110E', 0.88),
          rim: mixHex(accent, '#FFFFFF', 0.45),
          opacity: 0.86,
        }
      : { top: '#1C2F29', bottom: '#0D1814', rim: '#A9CCC0', opacity: 0.82 };
  }
  return accent
    ? {
        top: mixHex(accent, '#FFFFFF', 0.86),
        bottom: mixHex(accent, '#FFFFFF', 0.78),
        rim: mixHex(accent, '#FFFFFF', 0.25),
        opacity: 0.9,
        pale: true,
      }
    : { top: '#FFFFFF', bottom: '#EEF7F2', rim: '#8FC4AE', opacity: 0.86, pale: true };
}
