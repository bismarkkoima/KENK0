import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

import type {
  GlassTextCanvasProps,
  LiquidCanvasProps,
  WaterVariant,
} from '@/components/liquid/types';

// Metro serves the file and gives back its address.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const wasm = require('canvaskit-wasm/bin/full/canvaskit.wasm') as string | { uri: string };
const opts = { locateFile: () => (typeof wasm === 'string' ? wasm : wasm.uri) };

// Browsers have no built-in Skia, so its WebAssembly build has to load before each canvas.

export function LazyLiquidCanvas(props: LiquidCanvasProps) {
  return (
    <WithSkiaWeb
      opts={opts}
      getComponent={() => import('@/components/liquid/liquid-canvas')}
      componentProps={props}
    />
  );
}

export function LazyWaterCanvas(props: { width: number; height: number; variant: WaterVariant }) {
  return (
    <WithSkiaWeb
      opts={opts}
      getComponent={() => import('@/components/liquid/water-canvas')}
      componentProps={props}
    />
  );
}

export function LazyGlassTextCanvas(props: GlassTextCanvasProps) {
  return (
    <WithSkiaWeb
      opts={opts}
      getComponent={() => import('@/components/liquid/glass-text-canvas')}
      componentProps={props}
    />
  );
}
