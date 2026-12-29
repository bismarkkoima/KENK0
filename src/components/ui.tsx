import { useId, type PropsWithChildren, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, LinearGradient, Stop } from 'react-native-svg';

import { Icon, type AppIcon } from '@/components/icon';
import { GlassText } from '@/components/liquid/glass-text';
import { LiquidSurface, Water } from '@/components/liquid/liquid-surface';
import { cardPalette, mixHex } from '@/components/liquid/palette';
import { ThemedText } from '@/components/themed-text';
import {
  FontFiles,
  Gradients,
  MaxContentWidth,
  OnGradient,
  Radius,
  Spacing,
  TabBarHeight,
  type GradientName,
  type ThemeColor,
} from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { glassControl, linearGradient, withAlpha } from '@/lib/style';

export type IconName = AppIcon;

/** Blue-violet water behind full-screen experiences like the meditation player. */
export function AuroraBackground() {
  const dark = useColorScheme() === 'dark';
  return <Water variant={dark ? 'calm' : 'pale'} />;
}

/** Scrollable page with a large rounded title, safe-area padding and a capped width. */
export function Screen({
  children,
  title,
  subtitle,
  right,
  tabs = true,
}: PropsWithChildren<{ title?: string; subtitle?: string; right?: ReactNode; tabs?: boolean }>) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.fill}>
      {/* The tabs share one backdrop, drawn by their layout. */}
      {!tabs && <Backdrop />}
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[
          styles.screenContent,
          {
            // Tab screens draw under the status bar; stack screens already sit below a header.
            paddingTop: (tabs ? insets.top : 0) + Spacing.three,
            paddingBottom: insets.bottom + (tabs ? TabBarHeight : 0) + Spacing.six,
          },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          {title && (
            <View style={styles.header}>
              <View style={styles.headerText}>
                {subtitle && (
                  <ThemedText type="smallBold" themeColor="textSecondary">
                    {subtitle}
                  </ThemedText>
                )}
                <GlassText
                  text={title}
                  font="sans"
                  fontSize={36}
                  lineHeight={42}
                  letterSpacing={-1}
                />
              </View>
              {right && <View style={styles.headerRight}>{right}</View>}
            </View>
          )}
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

/** The app background: still green water, lit from above (pale mint in light mode). */
export function Backdrop() {
  const dark = useColorScheme() === 'dark';
  return <Water variant={dark ? 'deep' : 'pale'} />;
}

/** A clear glass bar or panel, for controls that float above the content. */
export function Glass({
  children,
  style,
  radius = Radius.card,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; radius?: number }>) {
  const dark = useColorScheme() === 'dark';
  return (
    <View style={style}>
      <LiquidSurface palette={cardPalette(dark)} radius={radius} wave={0.6} />
      {children}
    </View>
  );
}

/** Glass card. Pass `accent` to tint the glass with one of the accent colors. */
export function Card({
  children,
  style,
  accent,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; accent?: GradientName }>) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const palette = cardPalette(dark, accent && theme[Gradients[accent][0]]);
  return (
    <View style={[styles.card, style]}>
      <LiquidSurface palette={palette} seed={accent ? 2.4 : 1} />
      {children}
    </View>
  );
}

/** Large panel of brightly colored glass that leads a screen. Text on it uses `OnGradient`. */
export function GlassHero({
  name,
  style,
  children,
}: PropsWithChildren<{ name: GradientName; style?: StyleProp<ViewStyle> }>) {
  const theme = useTheme();
  const [from, to] = Gradients[name];
  return (
    <View style={style}>
      <LiquidSurface
        palette={{
          top: mixHex(theme[from], theme[to], 0.45),
          bottom: theme[from],
          rim: mixHex(theme[to], '#FFFFFF', 0.6),
        }}
        radius={34}
        wave={1.9}
        seed={3}
        bubbles
      />
      {children}
    </View>
  );
}

/** Card heading row: bold rounded title with an optional trailing element. */
export function CardTitle({ children, right }: PropsWithChildren<{ right?: ReactNode }>) {
  return (
    <View style={styles.cardTitle}>
      <ThemedText type="heading" style={styles.flexShrink}>
        {children}
      </ThemedText>
      {right}
    </View>
  );
}

export function SectionTitle({ children, right }: PropsWithChildren<{ right?: ReactNode }>) {
  return (
    <View style={styles.sectionTitle}>
      <ThemedText type="heading">{children}</ThemedText>
      {right}
    </View>
  );
}

/**
 * A view filled with one of the accent gradients. `raised` gives it a glossy, 3D look: a light
 * sheen across the top, a soft inner shadow at the bottom and a colored glow underneath.
 */
export function GradientFill({
  name,
  style,
  angle = 135,
  raised = false,
  children,
}: PropsWithChildren<{
  name: GradientName;
  style?: StyleProp<ViewStyle>;
  angle?: number;
  raised?: boolean;
}>) {
  const theme = useTheme();
  const [from, to] = Gradients[name];
  if (!raised) {
    return <View style={[linearGradient(theme[from], theme[to], angle), style]}>{children}</View>;
  }
  return (
    <View
      style={[
        linearGradient(theme[to], theme[from], 180),
        {
          borderWidth: 1,
          borderColor: withAlpha(mixHex(theme[to], '#FFFFFF', 0.5), 0.8),
          boxShadow: `0 4px 16px ${withAlpha(theme[from], 0.35)}, inset 0 -4px 9px rgba(0,0,0,0.20), inset 0 0 8px rgba(255,255,255,0.30), inset 0 2px 1px rgba(255,255,255,0.5)`,
        },
        style,
      ]}>
      <View
        pointerEvents="none"
        style={[styles.gloss, linearGradient('rgba(255,255,255,0.42)', 'rgba(255,255,255,0)', 180)]}
      />
      {children}
    </View>
  );
}

export function ProgressBar({
  value,
  max,
  color = 'tint',
  height = 8,
  warnOver = false,
}: {
  value: number;
  max: number;
  color?: GradientName;
  height?: number;
  /** Turn red past the goal — for limits like calories, not targets like water. */
  warnOver?: boolean;
}) {
  const theme = useTheme();
  const ratio = max > 0 ? Math.min(value / max, 1) : 0;
  const over = warnOver && value > max;
  return (
    <View
      style={[
        styles.track,
        {
          height,
          borderRadius: height / 2,
          backgroundColor: withAlpha(theme[Gradients[color][0]], 0.18),
        },
      ]}>
      {over ? (
        <View style={[styles.barFill, { width: '100%', backgroundColor: theme.danger }]} />
      ) : (
        <GradientFill
          name={color}
          angle={90}
          style={[styles.barFill, { width: `${ratio * 100}%`, borderRadius: height / 2 }]}
        />
      )}
    </View>
  );
}

type RingSpec = { progress: number; color: GradientName; warnOver?: boolean };

/** Circular progress ring with a gradient stroke over a dim track of the same color. */
export function Ring({
  size,
  stroke = 12,
  progress,
  color = 'tint',
  warnOver = false,
  children,
}: PropsWithChildren<{ size: number; stroke?: number } & RingSpec>) {
  return (
    <Rings size={size} stroke={stroke} rings={[{ progress, color, warnOver }]}>
      {children}
    </Rings>
  );
}

/** Concentric rings, outermost first — like Apple's Activity rings. */
export function Rings({
  size,
  stroke = 12,
  gap = 3,
  rings,
  children,
}: PropsWithChildren<{ size: number; stroke?: number; gap?: number; rings: RingSpec[] }>) {
  const theme = useTheme();
  // SVG gradient ids are document-wide on web, so each ring needs its own.
  const baseId = `ring-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  const c = size / 2;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={styles.ringSvg}>
        <Defs>
          {rings.map((ring, i) => {
            const [from, to] = Gradients[ring.color];
            const over = ring.warnOver && ring.progress > 1;
            return (
              <LinearGradient key={i} id={`${baseId}-${i}`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={over ? theme.danger : theme[from]} />
                <Stop offset="1" stopColor={over ? theme.danger : theme[to]} />
              </LinearGradient>
            );
          })}
        </Defs>
        {rings.map((ring, i) => {
          const r = c - stroke / 2 - i * (stroke + gap);
          const circumference = 2 * Math.PI * r;
          const clamped = Math.max(0, Math.min(ring.progress, 1));
          return (
            <G key={i}>
              <Circle
                cx={c}
                cy={c}
                r={r}
                stroke={withAlpha(theme[Gradients[ring.color][0]], 0.22)}
                strokeWidth={stroke}
                fill="none"
              />
              {/* Lit walls of the tube. */}
              {[r - stroke / 2 + 0.6, r + stroke / 2 - 0.6].map((edge) => (
                <Circle
                  key={edge}
                  cx={c}
                  cy={c}
                  r={edge}
                  stroke={mixHex(theme[Gradients[ring.color][1]], '#FFFFFF', 0.25)}
                  strokeOpacity={0.55}
                  strokeWidth={1.1}
                  fill="none"
                />
              ))}
              {clamped > 0 && (
                // Soft glow under the progress arc.
                <Circle
                  cx={c}
                  cy={c}
                  r={r}
                  stroke={theme[Gradients[ring.color][0]]}
                  strokeOpacity={0.28}
                  strokeWidth={stroke * 1.7}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={circumference * (1 - clamped)}
                  transform={`rotate(-90 ${c} ${c})`}
                />
              )}
              {clamped > 0 && (
                <Circle
                  cx={c}
                  cy={c}
                  r={r}
                  stroke={`url(#${baseId}-${i})`}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={circumference * (1 - clamped)}
                  transform={`rotate(-90 ${c} ${c})`}
                />
              )}
              {/* Shine along the top of the tube. */}
              <Circle
                cx={c}
                cy={c}
                r={r + stroke * 0.2}
                stroke="#FFFFFF"
                strokeOpacity={0.4}
                strokeWidth={Math.max(1, stroke * 0.1)}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${circumference * 0.2} ${circumference}`}
                transform={`rotate(-150 ${c} ${c})`}
              />
            </G>
          );
        })}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  color = 'tint',
  disabled,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  color?: GradientName;
  disabled?: boolean;
  icon?: IconName;
}) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const primary = variant === 'primary';
  const textColor = primary ? OnGradient[color] : theme.text;
  const content = (
    <View style={styles.buttonContent}>
      {icon && <Icon name={icon} size={18} color={textColor} />}
      <ThemedText type="smallBold" style={[styles.buttonText, { color: textColor }]}>
        {label}
      </ThemedText>
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}>
      {primary ? (
        <GradientFill name={color} raised style={styles.button}>
          {content}
        </GradientFill>
      ) : (
        <View style={[styles.button, glassControl(dark)]}>{content}</View>
      )}
    </Pressable>
  );
}

/** Round button holding a single icon, like the Fitness header buttons. */
export function IconButton({
  icon,
  label,
  onPress,
  size = 48,
  color,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  color?: ThemeColor;
}) {
  const theme = useTheme();
  const scheme = useColorScheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.center,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
        glassControl(scheme === 'dark'),
      ]}>
      <Icon name={icon} size={size * 0.44} color={theme[color ?? 'text']} />
    </Pressable>
  );
}

/** Big round accent button with a play (or other) glyph. */
export function PlayButton({
  label,
  onPress,
  color = 'tint',
  size = 60,
  icon = PLAY_ICON,
}: {
  label: string;
  /** Omit when the button sits inside a larger pressable card; it then renders as a glyph. */
  onPress?: () => void;
  color?: GradientName;
  size?: number;
  icon?: IconName;
}) {
  const circle = (
    <GradientFill
      name={color}
      raised
      style={[styles.center, { width: size, height: size, borderRadius: size / 2 }]}>
      <Icon name={icon} size={size * 0.42} color={OnGradient[color]} />
    </GradientFill>
  );
  if (!onPress) return circle;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.92 : 1 }] })}>
      {circle}
    </Pressable>
  );
}

export const PLAY_ICON: IconName = { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' };

/** Small rounded square holding an icon on an accent fill. */
export function IconTile({
  icon,
  color,
  size = 44,
}: {
  icon: IconName;
  color: GradientName;
  size?: number;
}) {
  return (
    <GradientFill
      name={color}
      raised
      style={[styles.center, { width: size, height: size, borderRadius: size * 0.32 }]}>
      <Icon name={icon} size={size * 0.5} color={OnGradient[color]} />
    </GradientFill>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color = 'tint',
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  color?: GradientName;
}) {
  const dark = useColorScheme() === 'dark';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      {selected ? (
        <GradientFill name={color} raised style={styles.chip}>
          <ThemedText type="smallBold" style={{ color: OnGradient[color] }}>
            {label}
          </ThemedText>
        </GradientFill>
      ) : (
        <View style={[styles.chip, glassControl(dark)]}>
          <ThemedText type="smallBold">{label}</ThemedText>
        </View>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label?: string }) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  return (
    <View style={styles.field}>
      {label && (
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
      )}
      <TextInput
        placeholderTextColor={theme.textSecondary}
        {...props}
        style={[
          styles.input,
          {
            color: theme.text,
            backgroundColor: dark ? 'rgba(4,14,10,0.45)' : 'rgba(255,255,255,0.75)',
            borderColor: dark ? 'rgba(190,235,215,0.22)' : 'rgba(70,130,105,0.30)',
            fontFamily: FontFiles.DMSans[400],
          },
          props.style,
        ]}
      />
    </View>
  );
}

export function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText style={styles.statValue}>
        {value}
        {unit && (
          <ThemedText type="small" themeColor="textSecondary">
            {' '}
            {unit}
          </ThemedText>
        )}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexShrink: {
    flexShrink: 1,
  },
  screenContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  column: {
    flex: 1,
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.one,
  },
  headerText: {
    flexShrink: 1,
  },
  headerRight: {
    flexDirection: 'row',
    gap: Spacing.two + 4,
  },
  gloss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '52%',
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
  },
  card: {
    padding: Spacing.four - 4,
    gap: Spacing.three,
  },
  cardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.three,
    paddingHorizontal: Spacing.one,
  },
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
  },
  ringSvg: {
    position: 'absolute',
  },
  button: {
    minHeight: 54,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  buttonText: {
    fontSize: 17,
    letterSpacing: 0.1,
  },
  chip: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
  // Grows to share a row with other fields, but keeps its natural height when stacked.
  field: {
    gap: Spacing.one,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 6,
    fontSize: 16,
  },
  stat: {
    flex: 1,
    gap: Spacing.half,
  },
  statValue: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: 700,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
});
