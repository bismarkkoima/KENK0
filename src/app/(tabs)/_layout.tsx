import { Tabs } from 'expo-router/js-tabs';

import { StyleSheet, View } from 'react-native';

import { GlassTabBar } from '@/components/glass-tab-bar';
import { Backdrop } from '@/components/ui';

export default function TabsLayout() {
  return (
    <View style={styles.fill}>
      {/* One backdrop for all five tabs: a full-screen canvas each would waste memory. */}
      <Backdrop />
      <Tabs
        screenOptions={{ headerShown: false, sceneStyle: styles.scene }}
        tabBar={(props) => <GlassTabBar {...props} />}>
        <Tabs.Screen name="index" options={{ title: 'Summary' }} />
        <Tabs.Screen name="activity" options={{ title: 'Activity' }} />
        <Tabs.Screen name="food" options={{ title: 'Food' }} />
        <Tabs.Screen name="mind" options={{ title: 'Mind' }} />
        <Tabs.Screen name="progress" options={{ title: 'Trends' }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  scene: {
    backgroundColor: 'transparent',
  },
});
