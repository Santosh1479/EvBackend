import { Stack, usePathname } from "expo-router";
import {
  StatusBar,
  Platform,
  DeviceEventEmitter,
  AppState,
  View,
  Text,
  InteractionManager,
} from "react-native";
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  memo,
} from "react";
import * as NavigationBar from "expo-navigation-bar";
import SafeScreen from "../components/SafeScreen";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import Topbar from "../components/topbar";
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import apiClient from "../lib/api";
import { initNetworkListener } from "../lib/networkService";
import { registerForPushNotificationsAsync } from "../lib/notificationService";
import Toast from "react-native-toast-message";
import AppStatusScreen from "../components/AppStatusScreen";
import { mapErrorToStatus } from "../utils/showToast";

//  GLOBAL ERROR CONTEXT - Optimized
const GlobalErrorContext = React.createContext();

export const useGlobalError = () => {
  const context = React.useContext(GlobalErrorContext);
  if (!context) {
    throw new Error("useGlobalError must be used within GlobalErrorProvider");
  }
  return context;
};

//  MEMOIZED TOAST RENDERER - Prevents unnecessary re-renders
const ToastRenderer = memo(({ props, type, theme, isDark }) => {
  const variants = useMemo(
    () => ({
      success: { accent: theme.success },
      error: { accent: theme.error },
      info: { accent: theme.primary },
      warning: { accent: theme.warning },
    }),
    [theme]
  );

  const variant = variants[type] || variants.info;

  return (
    <View
      style={{
        width: "92%",
        alignSelf: "center",
        marginVertical: 8,
        borderRadius: 14,
        backgroundColor: theme.card,
        borderWidth: 1,
        borderColor: theme.border,
        flexDirection: "row",
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.25 : 0.08,
        shadowRadius: 10,
        elevation: 3,
      }}
    >
      {/* Accent bar */}
      <View
        style={{
          width: 4,
          backgroundColor: variant.accent,
        }}
      />

      {/* Content */}
      <View
        style={{
          flex: 1,
          paddingVertical: 16,
          paddingHorizontal: 18,
        }}
      >
        {props.text1 ? (
          <Text
            numberOfLines={1}
            style={{
              fontSize: 15,
              fontWeight: "600",
              color: theme.text,
              marginBottom: 4,
            }}
          >
            {props.text1}
          </Text>
        ) : null}

        {props.text2 ? (
          <Text
            numberOfLines={2}
            style={{
              fontSize: 13,
              fontWeight: "400",
              color: theme.text,
              lineHeight: 18,
            }}
          >
            {props.text2}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

ToastRenderer.displayName = "ToastRenderer";

//  OPTIMIZED LAYOUT CONTENT
function LayoutContent() {
  const pathname = usePathname();
  const { theme, isDark } = useTheme();

  //  REFS - Prevent re-renders
  const networkListenerRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  const notificationRefreshTimeoutRef = useRef(null);
  const isRefreshingRef = useRef(false);
  const mountedRef = useRef(true);
  const lastNotificationsFetchRef = useRef(0);

  //  STATE - Optimized
  const [isPaid, setIsPaid] = useState(true);
  const [globalError, setGlobalError] = useState(null);

  //  MEMOIZED CONSTANTS - Calculate once
  const hideTopbarRoutes = useMemo(
    () => [
      "/",
      "/Login",
      "/Register",
      "/Forgot_pass",
      "/About",
      "/PrivacyPolicy",
      "/TermsConditions",
      "/live_test",
    ],
    []
  );

  const shouldShowTopbar = useMemo(
    () => !hideTopbarRoutes.includes(pathname) && !pathname.includes("admin"),
    [pathname, hideTopbarRoutes]
  );

  //  OPTIMIZED: Set navigation bar color with debounce
  useEffect(() => {
    if (Platform.OS !== "android") return;

    // Use InteractionManager for smoother transitions
    const handle = InteractionManager.runAfterInteractions(() => {
      NavigationBar.setBackgroundColorAsync(theme.background).catch(() => {
        // Silent fail
      });
    });

    return () => handle.cancel();
  }, [theme.background]);

  //  OPTIMIZED: Refresh notifications with debounce
  const refreshNotifications = useCallback(async (force = false) => {
    // Prevent multiple simultaneous refreshes
    if (isRefreshingRef.current || !mountedRef.current) return;

    // Throttle repeated refreshes: skip if last fetch was within 30s unless forced
    const now = Date.now();
    const last = lastNotificationsFetchRef.current || 0;
    if (!force && now - last < 30 * 1000) {
      // console.log('[notifications] Skipping refresh; last fetch was recent');
      return;
    }

    try {
      isRefreshingRef.current = true;

      const role = await AsyncStorage.getItem("role");
      if (role?.toLowerCase() !== "students") {
        isRefreshingRef.current = false;
        return;
      }

      // ✅ Always fetch fresh notifications, don't use cache
      const response = await apiClient.get("/notifications");
      console.log("Notification refresh response:", response.data); // Debug log
      const { unreadCount } = response.data;

      if (mountedRef.current) {
        // ✅ Always update with fresh data from backend
        await AsyncStorage.setItem(
          "unreadNotifications",
          String(unreadCount || 0)
        );
        DeviceEventEmitter.emit("unreadCountChanged", unreadCount || 0);
        lastNotificationsFetchRef.current = Date.now();
        console.log('[Notifications] ✓ Fresh data fetched and stored');
      }
    } catch (error) {
      // Silent fail - don't break the app
      console.log("Notification refresh failed:", error.message);
    } finally {
      isRefreshingRef.current = false;
    }
  }, []);

  //  OPTIMIZED: Debounced notification refresh
  const debouncedRefreshNotifications = useCallback(() => {
    if (notificationRefreshTimeoutRef.current) {
      clearTimeout(notificationRefreshTimeoutRef.current);
    }

    notificationRefreshTimeoutRef.current = setTimeout(() => {
      refreshNotifications();
    }, 500); // 500ms debounce
  }, [refreshNotifications]);

  //  OPTIMIZED: App state change handler
  const handleAppStateChange = useCallback(
    async (nextAppState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        // Use InteractionManager for smoother transitions
        InteractionManager.runAfterInteractions(() => {
          debouncedRefreshNotifications();
        });
      }
      appStateRef.current = nextAppState;
    },
    [debouncedRefreshNotifications]
  );

  //  OPTIMIZED: Check payment status with cache
  useEffect(() => {
    let isMounted = true;

    const checkIsPaid = async () => {
      try {
        const paid = await AsyncStorage.getItem("isPaid");
        if (isMounted) {
          setIsPaid(paid === "true");
        }
      } catch (error) {
        console.log("Failed to check payment status:", error);
      }
    };

    checkIsPaid();

    return () => {
      isMounted = false;
    };
  }, []);

  //  OPTIMIZED: Connectivity change handler
  const handleConnectivityChange = useCallback(
    async (isConnected) => {
      if (!isConnected || !mountedRef.current) return;

      try {
        const [userRole, token] = await Promise.all([
          AsyncStorage.getItem("role"),
          AsyncStorage.getItem("access_token"),
        ]);
        // Do not auto-refresh notifications on connectivity changes to avoid
        // repeated calls during flaky networks. Connectivity events are still
        // available for other purposes if needed.
      } catch (error) {
        console.log("Connectivity check failed:", error);
      }
    },
    []
  );

  //  OPTIMIZED: Initialize listeners with cleanup
  useEffect(() => {
    mountedRef.current = true;

    // Register for push notifications
    registerForPushNotificationsAsync().catch((error) => {
      console.log("Push notification registration failed:", error);
    });

    
    const appStateSubscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );

    // Network listener is initialized but will not trigger notification refreshes.
    try {
      networkListenerRef.current = initNetworkListener(handleConnectivityChange);
    } catch (error) {
      console.log("Network listener initialization failed:", error);
    }

    // Initial refresh on mount/login for students
    (async () => {
      try {
        const role = await AsyncStorage.getItem("role");
        if (role?.toLowerCase() === "students") {
          refreshNotifications();
        }
      } catch (err) {
        console.log("Initial notification refresh failed:", err?.message || err);
      }
    })();

    // Cleanup function
    return () => {
      mountedRef.current = false;

      // Clear timeout
      if (notificationRefreshTimeoutRef.current) {
        clearTimeout(notificationRefreshTimeoutRef.current);
      }

      // Remove listeners
      if (appStateSubscription) {
        appStateSubscription.remove();
      }

      if (networkListenerRef.current?.remove) {
        networkListenerRef.current.remove();
      }
    };
  }, [handleAppStateChange, handleConnectivityChange, debouncedRefreshNotifications]);

  //  OPTIMIZED: Toast config with memoization
  const toastConfig = useMemo(
    () => ({
      success: (props) => (
        <ToastRenderer props={props} type="success" theme={theme} isDark={isDark} />
      ),
      error: (props) => (
        <ToastRenderer props={props} type="error" theme={theme} isDark={isDark} />
      ),
      info: (props) => (
        <ToastRenderer props={props} type="info" theme={theme} isDark={isDark} />
      ),
      warning: (props) => (
        <ToastRenderer props={props} type="warning" theme={theme} isDark={isDark} />
      ),
    }),
    [theme, isDark]
  );

  //  OPTIMIZED: Global error context value
  const contextValue = useMemo(
    () => ({ setGlobalError, globalError }),
    [globalError]
  );

  //  OPTIMIZED: Stack screen options
  const stackScreenOptions = useMemo(
    () => ({
      headerShown: false,
      gestureEnabled: isPaid,
      gestureDirection: "horizontal",
      animation: "slide_from_right",
      animationDuration: 200, // Faster transitions
      freezeOnBlur: true, // Performance optimization
      lazy: true, // Lazy load screens
      detachPreviousScreen: true, // Memory optimization
    }),
    [isPaid]
  );

  //  SHOW GLOBAL ERROR SCREEN
  if (globalError) {
    return (
      <AppStatusScreen
        status={globalError}
        onRetry={() => setGlobalError(null)}
        loading={false}
      />
    );
  }

  return (
    <GlobalErrorContext.Provider value={contextValue}>
      <SafeScreen>
        <StatusBar
          barStyle={isDark ? "light-content" : "dark-content"}
          backgroundColor={theme.background}
          translucent={false}
          animated={true}
        />

        {shouldShowTopbar && <Topbar />}

        <Stack screenOptions={stackScreenOptions} />
      </SafeScreen>

      <Toast
        config={toastConfig}
        topOffset={120}
        autoHide={true}
        visibilityTime={3500}
        position="top"
      />
    </GlobalErrorContext.Provider>
  );
}

//  MEMOIZE LAYOUT CONTENT - Prevent unnecessary re-renders
const MemoizedLayoutContent = memo(LayoutContent);

//  ROOT LAYOUT - Optimized
export default function RootLayout() {
  return (
    <ThemeProvider>
      <MemoizedLayoutContent />
    </ThemeProvider>
  );
}