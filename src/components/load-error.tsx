import type { ErrorBoundaryProps } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Backdrop, Button, Card } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';

/** Shown in place of a screen that failed. Routes re-export it for Expo Router to pick up. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.fill}>
      <Backdrop />
      <View style={styles.column}>
        <Card>
          <ThemedText type="heading">This didn&apos;t load</ThemedText>
          <ThemedText themeColor="textSecondary">
            Kenko couldn&apos;t open this screen. Nothing you&apos;ve logged has been deleted. If it
            keeps happening, close Kenko and open it again.
          </ThemedText>
          <Button label="Try again" onPress={() => void retry()} />
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  column: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
  },
});
