import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

let EncryptedStorage = null;

// Lazy load EncryptedStorage only on native platforms
if (Platform.OS !== 'web') {
  try {
    EncryptedStorage = require('react-native-encrypted-storage').default;
  } catch (e) {
    console.warn('EncryptedStorage not available, falling back to AsyncStorage');
  }
}

/**
 * Platform-aware storage manager
 * Uses EncryptedStorage on native platforms (iOS/Android)
 * Uses AsyncStorage fallback on web platform
 */
export const StorageManager = {
  /**
   * Set an item in storage
   * @param {string} key - The storage key
   * @param {string} value - The value to store
   */
  setItem: async (key, value) => {
    try {
      if (Platform.OS === 'web' || !EncryptedStorage) {
        // Use AsyncStorage on web or if EncryptedStorage is not available
        await AsyncStorage.setItem(key, value);
      } else {
        // Use EncryptedStorage on native platforms
        await EncryptedStorage.setItem(key, value);
      }
    } catch (error) {
      console.error(`Error setting item ${key}:`, error);
      throw error;
    }
  },

  /**
   * Get an item from storage
   * @param {string} key - The storage key
   * @returns {Promise<string|null>} The stored value or null if not found
   */
  getItem: async (key) => {
    try {
      if (Platform.OS === 'web' || !EncryptedStorage) {
        // Use AsyncStorage on web or if EncryptedStorage is not available
        return await AsyncStorage.getItem(key);
      } else {
        // Use EncryptedStorage on native platforms
        return await EncryptedStorage.getItem(key);
      }
    } catch (error) {
      console.error(`Error getting item ${key}:`, error);
      return null;
    }
  },

  /**
   * Remove an item from storage
   * @param {string} key - The storage key
   */
  removeItem: async (key) => {
    try {
      if (Platform.OS === 'web' || !EncryptedStorage) {
        // Use AsyncStorage on web or if EncryptedStorage is not available
        await AsyncStorage.removeItem(key);
      } else {
        // Use EncryptedStorage on native platforms
        await EncryptedStorage.removeItem(key);
      }
    } catch (error) {
      console.error(`Error removing item ${key}:`, error);
      throw error;
    }
  },

  /**
   * Clear all items from storage
   */
  clear: async () => {
    try {
      if (Platform.OS === 'web' || !EncryptedStorage) {
        // Use AsyncStorage on web or if EncryptedStorage is not available
        await AsyncStorage.clear();
      } else {
        // Use EncryptedStorage on native platforms
        await EncryptedStorage.clear();
      }
    } catch (error) {
      console.error('Error clearing storage:', error);
      throw error;
    }
  },
};

export default StorageManager;
