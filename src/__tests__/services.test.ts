import * as Notifications from 'expo-notifications';

import { saveSetting } from '@/db/queries';
import { FoodServiceBusyError, getFoodByBarcode, searchFoods } from '@/lib/open-food-facts';
import { restoreReminders } from '@/lib/reminders';
import { count } from '@/lib/text';

import { openTestDb } from './test-db';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  getPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
}));
const notifications = jest.mocked(Notifications);

afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('food search', () => {
  const respond = (status: number, body: unknown = {}) =>
    ({ status, ok: status === 200, json: async () => body }) as Response;
  const found = {
    products: [{ code: '1', product_name: 'Yogurt', nutriments: { 'energy-kcal_100g': 60 } }],
  };

  test('retries while the service is busy', async () => {
    jest.useFakeTimers();
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(respond(503))
      .mockResolvedValueOnce(respond(503))
      .mockResolvedValueOnce(respond(200, found));
    const result = searchFoods('yogurt');
    await jest.advanceTimersByTimeAsync(5000);
    expect(await result).toMatchObject([{ name: 'Yogurt', per100g: { calories: 60, protein: 0 } }]);
  });

  test('gives up with a "busy" error after three tries', async () => {
    jest.useFakeTimers();
    global.fetch = jest.fn().mockResolvedValue(respond(503));
    const failed = expect(searchFoods('yogurt')).rejects.toThrow(FoodServiceBusyError);
    await jest.advanceTimersByTimeAsync(5000);
    await failed;
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  test('an unknown barcode is not an error', async () => {
    global.fetch = jest.fn().mockResolvedValue(respond(404));
    expect(await getFoodByBarcode('123')).toBeNull();
  });
});

describe('reminders after a restore', () => {
  const lunch = { id: 'lunch', enabled: true, hour: 13, minute: 15 };

  test('are scheduled again', async () => {
    const db = await openTestDb();
    await saveSetting(db, 'reminders', [lunch]);
    notifications.getPermissionsAsync.mockResolvedValue({ granted: true } as never);
    expect(await restoreReminders(db)).toBeNull();
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: expect.objectContaining({ hour: 13, minute: 15 }) }),
    );
  });

  test('explain themselves when notifications are off', async () => {
    const db = await openTestDb();
    await saveSetting(db, 'reminders', [lunch]);
    notifications.getPermissionsAsync.mockResolvedValue({
      granted: false,
      canAskAgain: false,
    } as never);
    expect(await restoreReminders(db)).toMatch(/Allow notifications/);
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});

test('counts read naturally', () => {
  expect(count(1, 'workout')).toBe('1 workout');
  expect(count(0, 'meal')).toBe('0 meals');
});
