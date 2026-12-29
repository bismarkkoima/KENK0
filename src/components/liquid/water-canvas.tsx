import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

import { STATIC_CANVAS } from '@/components/liquid/static-canvas';
import type { WaterVariant } from '@/components/liquid/types';

/** Deep water seen from below: lit from above, with soft threads of light and a few bubbles. */
const SOURCE = `
uniform float2 size;
uniform float3 top;
uniform float3 middle;
uniform float3 bottom;
uniform float3 light;
uniform float strength;

float threads(float2 p) {
  float2 q = p;
  for (int i = 0; i < 4; i++) {
    q += 0.6 * float2(sin(q.y * 1.6 + float(i) * 1.1), cos(q.x * 1.4 - float(i) * 0.8));
  }
  float a = 1.0 - abs(sin(q.x * 1.2 + q.y * 0.5));
  float b = 1.0 - abs(sin(q.y * 1.1 - q.x * 0.7 + 0.8));
  return pow(a, 14.0) + pow(b, 16.0) * 0.8 + pow(a * b, 3.0) * 0.5;
}

float bubble(float2 p, float2 c, float r) {
  float2 v = p - c;
  float l = length(v);
  return smoothstep(1.2, 0.0, abs(l - r)) * (0.3 + 0.4 * smoothstep(-1.0, 1.0, -(v.x + v.y) / r))
       + smoothstep(r * 0.3, 0.0, length(v + r * 0.4)) * 0.8;
}

half4 main(float2 p) {
  float2 uv = p / size;
  float3 col = mix(top, middle, smoothstep(0.0, 0.42, uv.y));
  col = mix(col, bottom, smoothstep(0.38, 1.0, uv.y));
  float beam = exp(-length((uv - float2(0.62, 0.0)) * float2(1.3, 2.6)) * 2.2);
  // Plain color at the very top, so it runs on seamlessly from a header.
  float below = smoothstep(0.0, 0.09, uv.y);
  col += light * beam * 0.13 * below * strength;
  float fade = mix(0.34, 0.07, smoothstep(0.0, 0.75, uv.y));
  col += light * threads(p * 0.0085) * fade * 0.42 * below * strength;
  float b = bubble(p, size * float2(0.69, 0.050), 6.0) + bubble(p, size * float2(0.655, 0.060), 2.4)
          + bubble(p, size * float2(0.035, 0.225), 3.2) + bubble(p, size * float2(0.965, 0.215), 6.5)
          + bubble(p, size * float2(0.030, 0.650), 6.8) + bubble(p, size * float2(0.970, 0.645), 3.8);
  col += light * b * 0.42 * strength;
  return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}
`;

const effect = Skia.RuntimeEffect.Make(SOURCE);

type Rgb = [number, number, number];

const VARIANTS: Record<
  WaterVariant,
  { top: Rgb; middle: Rgb; bottom: Rgb; light: Rgb; strength: number }
> = {
  deep: {
    top: [0.106, 0.31, 0.231],
    middle: [0.063, 0.184, 0.141],
    bottom: [0.02, 0.055, 0.047],
    light: [0.5, 0.95, 0.76],
    strength: 1,
  },
  calm: {
    top: [0.13, 0.17, 0.4],
    middle: [0.08, 0.1, 0.26],
    bottom: [0.025, 0.04, 0.1],
    light: [0.62, 0.68, 1],
    strength: 1,
  },
  // Light mode. The threads are white on mint, so they stay quiet behind dark text.
  pale: {
    top: [0.79, 0.91, 0.85],
    middle: [0.86, 0.94, 0.9],
    bottom: [0.91, 0.96, 0.94],
    light: [1, 1, 1],
    strength: 1.2,
  },
};

export default function WaterCanvas({
  width,
  height,
  variant,
}: {
  width: number;
  height: number;
  variant: WaterVariant;
}) {
  if (!effect) return null;
  return (
    <Canvas {...STATIC_CANVAS} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Fill>
        <Shader source={effect} uniforms={{ size: [width, height], ...VARIANTS[variant] }} />
      </Fill>
    </Canvas>
  );
}
