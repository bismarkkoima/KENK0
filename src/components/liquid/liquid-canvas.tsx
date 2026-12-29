import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

import { STATIC_CANVAS } from '@/components/liquid/static-canvas';
import { BLEED, type LiquidCanvasProps } from '@/components/liquid/types';

/**
 * Draws one still piece of liquid glass: a softly wavy body with a lit rim, light rippling
 * inside it, a few bubbles, and (optionally) a glass orb the body flows around. It is a single
 * draw that only repeats when its size or colors change, so it stays cheap in a scrolling list.
 */
const SOURCE = `
uniform float2 size;     // canvas size, including the bleed on every side
uniform float bleed;
uniform float radius;
uniform float seed;
uniform float wave;
uniform float opacity;
uniform float pale;       // 1 = pale glass, drawn with a colored edge instead of a white one
uniform float bubbles;
uniform float3 top;      // body color at the top, and at the bottom
uniform float3 bottom;
uniform float3 rim;
uniform float3 orb;      // center x, center y, radius (0 = no orb)
uniform float3 orbDeep;
uniform float3 orbLight;

float smax(float a, float b, float k) {
  float h = clamp(0.5 - 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) + k * h * (1.0 - h);
}

// Signed distance to the body's edge: negative inside.
float body(float2 p) {
  float2 half_ = size * 0.5 - bleed;
  float2 c = p - size * 0.5;
  float w = (sin(c.x * 0.026 + seed) + sin(c.y * 0.031 + seed * 1.7)
          + sin((c.x + c.y) * 0.017 + seed * 2.3) * 0.7) * wave;
  float2 q = abs(c) - half_ + radius + 1.0 + wave;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius + w;
  if (orb.z > 0.0) d = smax(d, orb.z + 7.0 - length(p - orb.xy), 16.0);
  return d;
}

// Thin bright threads, like light through moving water.
float caustic(float2 p) {
  float2 q = p * 0.013 + seed;
  for (int i = 0; i < 3; i++) {
    q += 0.55 * float2(sin(q.y * 1.7 + float(i)), cos(q.x * 1.5 - float(i) * 1.3));
  }
  float a = 1.0 - abs(sin(q.x * 1.6 + q.y * 0.7));
  float b = 1.0 - abs(sin(q.y * 1.5 - q.x * 0.6 + 1.3));
  return pow(a, 9.0) * 0.6 + pow(b, 11.0) * 0.5;
}

float bubble(float2 p, float2 c, float r) {
  float2 v = p - c;
  float l = length(v);
  float ring = smoothstep(1.1, 0.0, abs(l - r + 0.6)) * (0.35 + 0.45 * smoothstep(-1.0, 1.0, -(v.x + v.y) / r));
  float shine = smoothstep(r * 0.28, 0.0, length(v + r * 0.4));
  return ring + shine * 0.9 + smoothstep(r, 0.0, l) * 0.05;
}

half4 main(float2 p) {
  float d = body(p);
  float2 e = float2(0.75, 0.0);
  float2 n = float2(body(p + e.xy) - body(p - e.xy), body(p + e.yx) - body(p - e.yx));
  n /= max(length(n), 0.0001);
  float depth = max(-d, 0.0);
  float inside = smoothstep(0.7, -0.7, d);
  float2 uv = (p - bleed) / (size - 2.0 * bleed);

  // Body: vertical color, darker in the middle, light collecting near the edges.
  float3 col = mix(top, bottom, smoothstep(0.0, 1.0, uv.y * 0.85 + uv.x * 0.15));
  float edge = exp(-depth / 13.0);
  float lit = dot(n, normalize(float2(-0.55, -0.83)));
  float add = 1.0 - 0.75 * pale;  // light added to pale glass would wash it out
  col += add * rim * edge * (0.05 + 0.20 * max(lit, 0.0) + 0.12 * max(-lit, 0.0));
  // Threads of light, kept away from the text in the middle left.
  float quiet = smoothstep(0.35, 1.0, uv.x) * 0.75 + exp(-depth / 16.0) * 0.6;
  col = mix(col + rim * caustic(p) * 0.26 * quiet, mix(col, rim, caustic(p) * 0.22 * quiet), pale);
  // Thickness of the glass: a dark line inside the rim, then a second faint reflection.
  col *= 1.0 - (0.30 - 0.24 * pale) * smoothstep(3.2, 0.0, abs(depth - 5.0));
  col += add * rim * 0.17 * smoothstep(1.6, 0.0, abs(depth - 8.5)) * (0.35 + 0.65 * abs(lit));
  // The rim itself, brightest where it faces the light and on the far side.
  // It thins and fades along the edge, as light on a real droplet does.
  float vary = 0.72 + 0.28 * sin(p.x * 0.035 + p.y * 0.022 + seed * 3.0);
  float line = smoothstep(1.5, 0.0, abs(depth - 1.3)) * vary;
  col = mix(col, mix(rim, float3(1.0), 0.55 * (1.0 - pale)), line * (0.34 + 0.5 * pow(abs(lit), 2.0)));

  if (orb.z > 0.0) {
    // Orange light from the orb spilling into the glass around it.
    float near = exp(-max(length(p - orb.xy) - orb.z, 0.0) / 11.0);
    col += orbLight * near * 0.34;
  }
  float bub = bubble(p, float2(size.x - bleed - 21.0, size.y - bleed - 44.0), 6.0)
            + bubble(p, float2(size.x - bleed - 27.0, size.y - bleed - 25.0), 2.8)
            + bubble(p, float2(size.x * 0.60, bleed + 17.0), 3.4)
            + bubble(p, float2(size.x * 0.65, bleed + 26.0), 2.2)
            + bubble(p, float2(size.x - bleed - 17.0, size.y * 0.60), 3.6);
  col = mix(col, mix(rim, float3(1.0), 0.6 * (1.0 - pale)), clamp(bub * bubbles, 0.0, 1.0));

  // The edge is always more solid than the middle, as in a real lens.
  float alpha = inside * mix(opacity, 0.97, edge * 0.7);
  float3 outc = clamp(col, 0.0, 1.0) * alpha;
  // Colored glow just outside the edge.
  float glow = exp(-max(d, 0.0) / 5.0) * 0.17 * (1.0 - inside) * smoothstep(bleed, 0.0, d);
  outc += rim * glow * 0.75;
  alpha += glow;

  if (orb.z > 0.0) {
    float2 v = (p - orb.xy) / orb.z;
    float l = length(v);
    float mask = smoothstep(1.0 + 0.8 / orb.z, 1.0 - 0.8 / orb.z, l);
    float z = sqrt(max(1.0 - l * l, 0.0));
    float3 g = mix(orbDeep, orbLight, smoothstep(-0.9, 1.0, v.y * 0.75 + z * 0.35));
    g = mix(g, orbDeep * 0.62, smoothstep(0.45, 0.92, l) * 0.6);
    g += orbLight * smoothstep(0.84, 1.0, l) * 0.55;                       // fresnel edge
    g += float3(1.0, 0.95, 0.85) * smoothstep(0.55, 0.0, length((v - float2(-0.30, -0.66)) * float2(0.85, 2.1))) * 0.85;
    g += float3(1.0, 0.85, 0.6) * smoothstep(0.10, 0.0, abs(l - 0.86)) * smoothstep(0.1, 0.9, v.y) * 0.6;
    g += orbLight * caustic(p * 2.3) * 0.25;
    g += (bubble(p, orb.xy + orb.z * float2(0.52, -0.22), 4.2)
        + bubble(p, orb.xy + orb.z * float2(0.34, 0.60), 4.6)
        + bubble(p, orb.xy + orb.z * float2(-0.52, 0.42), 3.0)
        + bubble(p, orb.xy + orb.z * float2(0.62, 0.12), 2.2)) * float3(1.0, 0.9, 0.75);
    float halo = exp(-max(l - 1.0, 0.0) * 7.0) * 0.5 * (1.0 - mask) * smoothstep(bleed, 0.0, d - orb.z);
    outc += orbLight * halo * 0.55;
    alpha = max(alpha, halo * 0.6);
    outc = mix(outc, clamp(g, 0.0, 1.0), mask);
    alpha = mix(alpha, 1.0, mask);
  }
  alpha = clamp(alpha, 0.0, 1.0);
  return half4(half3(min(outc, float3(alpha))), half(alpha));
}
`;

const effect = Skia.RuntimeEffect.Make(SOURCE);

/** `#RRGGBB` → [r, g, b] from 0 to 1. */
function rgb(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export default function LiquidCanvas({
  width,
  height,
  palette,
  orb,
  seed,
  radius,
  wave,
  bubbles,
}: LiquidCanvasProps) {
  if (!effect) return null;
  return (
    <Canvas {...STATIC_CANVAS} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Fill>
        <Shader
          source={effect}
          uniforms={{
            size: [width + BLEED * 2, height + BLEED * 2],
            bleed: BLEED,
            radius: Math.min(radius, height / 2 - 1, width / 2 - 1),
            seed,
            wave,
            opacity: palette.opacity ?? 0.95,
            pale: palette.pale ? 1 : 0,
            bubbles: bubbles ? 1 : 0,
            top: rgb(palette.top),
            bottom: rgb(palette.bottom),
            rim: rgb(palette.rim),
            orb: orb ? [orb.x + BLEED, orb.y + BLEED, orb.radius] : [0, 0, 0],
            orbDeep: rgb(orb?.deep ?? '#000000'),
            orbLight: rgb(orb?.light ?? '#000000'),
          }}
        />
      </Fill>
    </Canvas>
  );
}
