import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { Icon, type AppIcon } from '@/components/icon';
import { LiquidSurface } from '@/components/liquid/liquid-surface';
import { cardPalette } from '@/components/liquid/palette';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, TabBarHeight } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { withAlpha } from '@/lib/style';

const ICONS: Record<string, AppIcon> = {
  index: { mci: 'chart-donut' },
  activity: { mci: 'run-fast' },
  food: { mci: 'silverware-fork-knife' },
  mind: { mci: 'head-cog-outline' },
  progress: { mci: 'chart-timeline-variant-shimmer' },
};

/** Bottom tab bar made of the same liquid glass as the cards, with a wavy top edge. */
export function GlassTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const keyboardOpen = useKeyboardOpen();
  if (keyboardOpen) return null;

  return (
    <View style={[styles.bar, { height: TabBarHeight + insets.bottom }]}>
      {/* The glass runs past the sides and bottom, so only its wavy top edge shows. */}
      <View style={styles.surface}>
        <LiquidSurface
          palette={{ ...cardPalette(dark), opacity: 0.99 }}
          radius={30}
          wave={2.6}
          seed={4.2}
        />
      </View>
      <View style={styles.row} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const label = descriptors[route.key].options.title ?? route.name;
          const color = focused ? theme.tintText : theme.textSecondary;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              aria-selected={focused}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={styles.tab}>
              <View
                style={
                  focused && {
                    borderRadius: 20,
                    boxShadow: `0 0 18px ${withAlpha(theme.tint, 0.35)}`,
                  }
                }>
                <Icon name={ICONS[route.name]} size={26} color={color} />
              </View>
              <ThemedText
                type="smallBold"
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                style={[styles.label, { color }]}>
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Android lifts the bar above the keyboard, where it would cover the field being typed in. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  surface: {
    position: 'absolute',
    top: 0,
    left: -14,
    right: -14,
    bottom: -40,
  },
  row: {
    flexDirection: 'row',
    height: TabBarHeight,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 6,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: 6,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
  },
});
