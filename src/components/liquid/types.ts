/** Extra canvas around the glass, so its glow and the orb can spill over the edge. */
export const BLEED = 16;

export type LiquidPalette = { top: string; bottom: string; rim: string };

/** A glass sphere set into the panel. Position is in the panel's own coordinates. */
export type LiquidOrb = { x: number; y: number; radius: number; deep: string; light: string };

export type LiquidCanvasProps = {
  width: number;
  height: number;
  palette: LiquidPalette;
  orb?: LiquidOrb;
  /** Changes the wave shape, so neighbouring panels don't look identical. */
  seed: number;
};
