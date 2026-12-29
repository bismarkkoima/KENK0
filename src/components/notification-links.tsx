import * as Notifications from 'expo-notifications';
import { router, usePathname } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { LIVE_ID } from '@/lib/live-notification';
import { getLiveWorkout } from '@/lib/live-workout';

/** Opens the running workout when its notification is tapped, even if the app was closed. */
export function NotificationLinks() {
  // Browsers don't have these notifications.
  return Platform.OS === 'web' ? null : <LiveWorkoutLink />;
}

function LiveWorkoutLink() {
  const db = useSQLiteContext();
  const pathname = usePathname();
  const response = Notifications.useLastNotificationResponse();
  const id = response?.notification.request.identifier;

  useEffect(() => {
    if (!id?.startsWith(LIVE_ID)) return;
    // Handle each tap once.
    Notifications.clearLastNotificationResponse();
    if (pathname.startsWith('/workout/')) return;
    // An old notification can outlive its workout; then there is nothing to return to.
    getLiveWorkout(db)
      .then((live) => {
        if (live) router.push({ pathname: '/workout/[type]', params: { type: live.type } });
      })
      .catch(() => {});
  }, [id, db, pathname]);

  return null;
}
