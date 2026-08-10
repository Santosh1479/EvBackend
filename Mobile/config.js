import Constants from 'expo-constants';
import { Platform } from 'react-native';

const extras = (Constants.expoConfig && Constants.expoConfig.extra) ||
               (Constants.manifest && Constants.manifest.extra) || {};

const getConfig = () => {
  const environment = extras.APP_ENV || 'production';

  let baseUrl;
  if (environment === 'development') {
    baseUrl = Platform.OS === 'android'
      ? (extras.API_BASE_URL_DEV || "http://localhost:3000/") 
      : (extras.API_BASE_URL || "http://localhost:3000/");    
  } else {
    baseUrl = Platform.OS === 'android'
      ? (extras.API_BASE_URL_ANDROID || extras.API_BASE_URL)
      : (extras.API_BASE_URL || "http://localhost:3000/");
  }

  return {
    BASE_URL: baseUrl,
    REQUEST_TIMEOUT: 20000,
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 2000,
  };
};

export default getConfig();