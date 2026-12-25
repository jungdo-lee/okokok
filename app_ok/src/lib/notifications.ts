import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { api } from '../api/adminOk';

/**
 * Request push notification permissions and register the native FCM/APNS token
 * with the backend. Returns the token string on success, null on failure.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) {
    console.warn('Push notifications require a physical device');
    return null;
  }

  // Request permission
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  // Set up Android notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  }

  // Get native device push token (FCM on Android, APNS on iOS)
  const { data: token } = await Notifications.getDevicePushTokenAsync();
  const tokenType = Platform.OS === 'android' ? 'FCM' : 'APNS';

  // Register with backend
  await api.registerToken(String(token), tokenType);

  return String(token);
}
