import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const registerForPushNotificationsAsync = async () => {
  if (!Device.isDevice) {
    // console.log('[notificationService] Simulator detected - local notifications only');
    return null;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
    //   console.log('[notificationService] Notification permissions denied - local notifications only');
      return null;
    }

    console.log('[notificationService] ✓ Using local notifications');
    return "local-notifications-enabled";
  } catch (error) {
    // console.log('[notificationService] Notifications disabled:', error.message);
    return null;
  }
};

export const showLocalNotification = (title, body, data = {}) => {
  Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      badge: 1,
      data,
    },
    trigger: null, // Show immediately
  }).catch((error) => {
    // console.error('[notificationService] Error showing notification:', error);
  });
};