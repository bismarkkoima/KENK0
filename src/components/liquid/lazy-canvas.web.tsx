import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

import type { LiquidCanvasProps } from '@/components/liquid/types';

// Metro serves the file and gives back its address.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const wasm = require('canvaskit-wasm/bin/full/canvaskit.wasm') as string | { uri: string };
const wasmUrl = typeof wasm === 'string' ? wasm : wasm.uri;

/** Browsers have no built-in Skia, so its WebAssembly build has to load before the canvas. */
export function LazyLiquidCanvas(props: LiquidCanvasProps) {
  return (
    <WithSkiaWeb
      opts={{ locateFile: () => wasmUrl }}
      getComponent={() => import('@/components/liquid/liquid-canvas')}
      componentProps={props}
    />
  );
}
