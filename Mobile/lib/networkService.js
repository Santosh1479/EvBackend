import NetInfo from '@react-native-community/netinfo';

let isOnline = true;
let unsubscribe = null;

export const initNetworkListener = (onConnectivityChange) => {
  try {
    // console.log('[networkService] Initializing network listener with NetInfo...');
    
    // Subscribe to network state updates
    unsubscribe = NetInfo.addEventListener((state) => {
      const wasOffline = !isOnline;
      isOnline = state.isConnected && state.isInternetReachable;

      console.log('[networkService] Network state changed:', {
        isConnected: state.isConnected,
        isInternetReachable: state.isInternetReachable,
        type: state.type,
        isOnline: isOnline,
      });

      if (wasOffline && isOnline) {
        // console.log('[networkService] ✓ Internet restored');
        onConnectivityChange(true);
      } else if (!wasOffline && !isOnline) {
        // console.log('[networkService] ✗ Internet lost');
        onConnectivityChange(false);
      }
    });

    // console.log('[networkService] ✓ Network listener initialized');
    
    // Return unsubscribe function
    return {
      remove: () => {
        if (unsubscribe) {
        //   console.log('[networkService] Removing network listener');
          unsubscribe();
        }
      }
    };
  } catch (error) {
    // console.error('[networkService] Error initializing network listener:', error);
    
    // Fallback: periodic check
    const interval = setInterval(async () => {
      try {
        const state = await NetInfo.fetch();
        const wasOffline = !isOnline;
        isOnline = state.isConnected && state.isInternetReachable;

        if (wasOffline && isOnline) {
        //   console.log('[networkService] ✓ Internet restored (fallback)');
          onConnectivityChange(true);
        } else if (!wasOffline && !isOnline) {
        //   console.log('[networkService] ✗ Internet lost (fallback)');
          onConnectivityChange(false);
        }
      } catch (err) {
        // console.debug('[networkService] Fallback check error:', err.message);
      }
    }, 5000);

    return {
      remove: () => clearInterval(interval),
    };
  }
};

export const isNetworkAvailable = async () => {
  try {
    const state = await NetInfo.fetch();
    return state.isConnected && state.isInternetReachable;
  } catch (error) {
    // console.error('[networkService] Error checking network:', error);
    return false;
  }
};

export const getNetworkState = async () => {
  try {
    const state = await NetInfo.fetch();
    return {
      isConnected: state.isConnected,
      isInternetReachable: state.isInternetReachable,
      type: state.type,
    };
  } catch (error) {
    // console.error('[networkService] Error getting network state:', error);
    return null;
  }
};