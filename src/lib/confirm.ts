import { Alert, Platform } from 'react-native';

/** Asks a yes/no question. Resolves to `true` only if the person picks `action`. */
export function confirm({
  title,
  message,
  action,
  cancel = 'Cancel',
  destructive = false,
}: {
  title: string;
  message: string;
  action: string;
  cancel?: string;
  destructive?: boolean;
}): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: cancel, style: 'cancel', onPress: () => resolve(false) },
      {
        text: action,
        style: destructive ? 'destructive' : 'default',
        onPress: () => resolve(true),
      },
    ]),
  );
}
