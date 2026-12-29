/** Extra canvas around the glass, so its glow can spill over the edge. */
export const BLEED = 16;

export type LiquidPalette = {
  top: string;
  bottom: string;
  /** Color of the light caught by the edge. */
  rim: string;
  /** How solid the body is, 0–1. Lower lets more of the water behind it through. */
  opacity?: number;
  /** Pale glass (light mode) needs a colored edge, because white light can't show on white. */
  pale?: boolean;
};

/** A glass sphere set into the panel. Position is in the panel's own coordinates. */
export type LiquidOrb = { x: number; y: number; radius: number; deep: string; light: string };

export type LiquidCanvasProps = {
  width: number;
  height: number;
  palette: LiquidPalette;
  orb?: LiquidOrb;
  /** Changes the wave shape, so neighbouring panels don't look identical. */
  seed: number;
  radius: number;
  /** Edge waviness in points. */
  wave: number;
  bubbles: boolean;
};

export type WaterVariant = 'deep' | 'calm' | 'pale';

export type GlassTextCanvasProps = {
  text: string;
  width: number;
  height: number;
  font: 'serif' | 'sans';
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  /** Gradient from the first line to the last. */
  colors: [string, string, string];
  /** Called once the glass version is on screen and the plain text can hide. */
  onReady: () => void;
};
