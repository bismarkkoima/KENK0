import { useCallback, useState } from 'react';
import { PixelRatio, View, type StyleProp, type ViewStyle } from 'react-native';

import { LazyGlassTextCanvas } from '@/components/liquid/lazy-canvas';
import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

type GlassColors = [string, string, string];

const DARK: GlassColors = ['#9FD8CF', '#D5F0E2', '#E9DFC2'];
const LIGHT: GlassColors = ['#0E5A45', '#0B4335', '#1B5E4A'];

/** The glass fonts cover Latin text; names in other scripts or with emoji stay plain. */
const DRAWABLE = /^[\u0020-\u024F\u2010-\u2027]*$/;

/**
 * Display text that looks cast in glass. The plain text underneath does the layout, is what
 * screen readers read, and stays visible if the glass version can't be drawn.
 */
export function GlassText({
  text,
  font = 'serif',
  fontSize,
  lineHeight,
  letterSpacing = 0,
  colors,
  style,
}: {
  text: string;
  font?: 'serif' | 'sans';
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  colors?: GlassColors;
  style?: StyleProp<ViewStyle>;
}) {
  const dark = useColorScheme() === 'dark';
  const palette = colors ?? (dark ? DARK : LIGHT);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  // The phone's text-size setting scales plain text automatically; match it.
  const scale = PixelRatio.getFontScale();
  const drawable = DRAWABLE.test(text);

  return (
    <View style={style}>
      <View
        onLayout={(e) =>
          setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })
        }>
        <ThemedText
          style={{
            fontFamily: font === 'serif' ? Fonts.serif : Fonts.sans,
            fontWeight: font === 'serif' ? 600 : 700,
            fontSize,
            lineHeight,
            letterSpacing,
            color: palette[1],
            opacity: ready && drawable ? 0 : 1,
          }}>
          {text}
        </ThemedText>
        {drawable && size.width > 0 && (
          <LazyGlassTextCanvas
            text={text}
            width={size.width}
            height={size.height}
            font={font}
            fontSize={fontSize * scale}
            lineHeight={lineHeight * scale}
            letterSpacing={letterSpacing}
            colors={palette}
            onReady={onReady}
          />
        )}
      </View>
    </View>
  );
}
