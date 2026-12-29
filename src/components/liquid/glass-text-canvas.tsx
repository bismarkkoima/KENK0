import {
  Canvas,
  Paragraph,
  Skia,
  TileMode,
  useFonts,
  type SkTextStyle,
} from '@shopify/react-native-skia';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { SourceSerif4_600SemiBold } from '@expo-google-fonts/source-serif-4/600SemiBold';
import { useEffect, useMemo } from 'react';

import { STATIC_CANVAS } from '@/components/liquid/static-canvas';
import type { GlassTextCanvasProps } from '@/components/liquid/types';

const PAD = 4;

/** Text filled with a soft gradient and a lit upper edge, so it looks cut from glass. */
export default function GlassTextCanvas({
  text,
  width,
  height,
  font,
  fontSize,
  lineHeight,
  letterSpacing,
  colors,
  onReady,
}: GlassTextCanvasProps) {
  const fonts = useFonts({ serif: [SourceSerif4_600SemiBold], sans: [DMSans_700Bold] });
  const [c1, c2, c3] = colors;

  const paragraph = useMemo(() => {
    if (!fonts) return null;
    const paint = Skia.Paint();
    paint.setShader(
      Skia.Shader.MakeLinearGradient(
        { x: 0, y: 0 },
        { x: width * 0.85, y: height },
        [Skia.Color(c1), Skia.Color(c2), Skia.Color(c3)],
        [0, 0.5, 1],
        TileMode.Clamp,
      ),
    );
    const style: SkTextStyle = {
      fontFamilies: [font],
      fontSize,
      letterSpacing,
      heightMultiplier: lineHeight / fontSize,
      shadows: [
        { color: Skia.Color('rgba(0,0,0,0.35)'), offset: { x: 0, y: 1.2 }, blurRadius: 2 },
        {
          color: Skia.Color('rgba(255,255,255,0.45)'),
          offset: { x: -0.4, y: -0.5 },
          blurRadius: 0,
        },
      ],
    };
    const p = Skia.ParagraphBuilder.Make({}, fonts).pushStyle(style, paint).addText(text).build();
    // A point of slack, so rounding never wraps a line the plain text kept whole.
    p.layout(width + 2);
    return p;
  }, [fonts, text, width, height, font, fontSize, lineHeight, letterSpacing, c1, c2, c3]);

  const ready = paragraph !== null;
  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);

  return (
    <Canvas
      {...STATIC_CANVAS}
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: -PAD,
        top: -PAD,
        width: width + PAD * 2 + 2,
        height: height + PAD * 2,
      }}>
      {paragraph && <Paragraph paragraph={paragraph} x={PAD} y={PAD} width={width + 2} />}
    </Canvas>
  );
}
