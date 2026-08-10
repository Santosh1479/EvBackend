import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  DeviceEventEmitter,
  Alert,
  Animated,
  Easing,
  Dimensions,
  PanResponder,
  Appearance,
  BackHandler,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import StorageManager from "../utils/StorageManager";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter, usePathname } from "expo-router";
import { useTheme } from "../context/ThemeContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Ionicons,
  MaterialIcons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import ProAvatar from "./ProAvatar";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

const MENU_ITEM_HEIGHT = 50;
const MENU_ITEM_MARGIN = 4;
const ITEM_HEIGHT = MENU_ITEM_HEIGHT + MENU_ITEM_MARGIN;

const MenuItem = React.memo(({ item, onPress, isActive, theme }) => {
  const isDisabled = item.disabled || isActive;

  const handlePress = async () => {
    if (isDisabled) return;

    if (item.params) {
      const params = await Promise.resolve(item.params);
      onPress({ pathname: item.route, params });
    } else {
      onPress(item.route);
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={isDisabled}
      activeOpacity={0.7}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 10,
        marginBottom: MENU_ITEM_MARGIN,
        backgroundColor: isActive
          ? `${theme.accent}12`
          : item.specialBg
            ? item.specialBg
            : "transparent",
        borderLeftWidth: item.borderLeft ? 3 : isActive ? 3 : 0,
        borderLeftColor:
          item.borderColor || (isActive ? theme.accent : "transparent"),
        opacity: isDisabled && !isActive ? 0.4 : 1,
        height: MENU_ITEM_HEIGHT,
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 9,
          backgroundColor: isActive ? `${theme.accent}15` : theme.card,
          justifyContent: "center",
          alignItems: "center",
          marginRight: 12,
          borderWidth: 1,
          borderColor: isActive ? `${theme.accent}25` : theme.border,
        }}
      >
        {typeof item.icon === "string" ? (
          <Text style={{ fontSize: 15 }}>{item.icon}</Text>
        ) : (
          item.icon(isActive, theme)
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 14,
            color: item.textColor || (isActive ? theme.accent : theme.text),
            fontWeight: isActive ? "600" : "500",
            letterSpacing: 0.1,
          }}
        >
          {item.label}
        </Text>
        {item.subtitle && (
          <Text
            style={{
              fontSize: 10,
              color: item.subtitleColor || theme.textLight,
              fontWeight: "500",
              marginTop: 1,
            }}
          >
            {item.subtitle}
          </Text>
        )}
      </View>
      {isActive && (
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: theme.accent,
          }}
        />
      )}
    </TouchableOpacity>
  );
});

const SkeletonMenuItem = ({ theme }) => (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 10,
      marginBottom: MENU_ITEM_MARGIN,
      height: MENU_ITEM_HEIGHT,
    }}
  >
    <View
      style={{
        width: 34,
        height: 34,
        borderRadius: 9,
        backgroundColor: theme.border,
        marginRight: 12,
        opacity: 0.4,
      }}
    />
    <View style={{ flex: 1, gap: 6 }}>
      <View
        style={{
          height: 12,
          width: "55%",
          backgroundColor: theme.border,
          borderRadius: 4,
          opacity: 0.4,
        }}
      />
      <View
        style={{
          height: 10,
          width: "35%",
          backgroundColor: theme.border,
          borderRadius: 4,
          opacity: 0.3,
        }}
      />
    </View>
  </View>
);

const Topbar = ({ name }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const [isLoadingMenuData, setIsLoadingMenuData] = useState(true);
  const isFirstLoadRef = useRef(true);

  const [displayName, setDisplayName] = useState("User");
  const [role, setRole] = useState("students");
  const [unreadCount, setUnreadCount] = useState(0);
  const [menuVisible, setMenuVisible] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [approved, setApproved] = useState(false);
  const [profilePicUrl, setProfilePicUrl] = useState(null);
  const [hasProfilePic, setHasProfilePic] = useState(false);
  const [userPlan, setUserPlan] = useState("college");
  const [verifyUpdateAccess, setVerifyUpdateAccess] = useState(false);
  const [authorizedAccessObj, setAuthorizedAccessObj] = useState(null);
  const [isPaid, setIsPaid] = useState(false);
  const [isOnOnboarding, setIsOnOnboarding] = useState(false);
  const [approvalStatus, setApprovalStatus] = useState(null);

  const [scaleAnim] = useState(new Animated.Value(1));
  const [rotateAnim] = useState(new Animated.Value(0));
  const [themeSwitchAnim] = useState(new Animated.Value(isDark ? 1 : 0));
  const [slideAnim] = useState(new Animated.Value(-screenWidth * 0.85));
  const [backdropAnim] = useState(new Animated.Value(0));
  const [closeButtonAnim] = useState(new Animated.Value(0));

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (evt, gestureState) =>
        Math.abs(gestureState.dx) > 10,
      onPanResponderMove: (evt, gestureState) => {
        if (menuVisible) {
          const newValue = -gestureState.dx;
          if (newValue >= -screenWidth * 0.85 && newValue <= 0) {
            slideAnim.setValue(newValue);
            backdropAnim.setValue(Math.abs(newValue) / (screenWidth * 0.85));
            closeButtonAnim.setValue(
              (Math.abs(newValue) / (screenWidth * 0.85)) * 1,
            );
          }
        } else {
          if (gestureState.dx > 0 && gestureState.dx < screenWidth * 0.85) {
            slideAnim.setValue(-screenWidth * 0.85 + gestureState.dx);
            backdropAnim.setValue(gestureState.dx / (screenWidth * 0.85));
            closeButtonAnim.setValue(
              (gestureState.dx / (screenWidth * 0.85)) * 1,
            );
          }
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        const threshold = screenWidth * 0.15;
        const shouldOpen = menuVisible
          ? gestureState.dx < -threshold
          : gestureState.dx > threshold;

        if (shouldOpen) {
          menuVisible ? closeMenu() : openMenu();
        } else {
          menuVisible
            ? Animated.parallel([
                Animated.timing(slideAnim, {
                  toValue: 0,
                  duration: 250,
                  useNativeDriver: true,
                }),
                Animated.timing(backdropAnim, {
                  toValue: 1,
                  duration: 250,
                  useNativeDriver: true,
                }),
                Animated.timing(closeButtonAnim, {
                  toValue: 1,
                  duration: 250,
                  useNativeDriver: true,
                }),
              ]).start()
            : Animated.parallel([
                Animated.timing(slideAnim, {
                  toValue: -screenWidth * 0.85,
                  duration: 250,
                  useNativeDriver: true,
                }),
                Animated.timing(backdropAnim, {
                  toValue: 0,
                  duration: 250,
                  useNativeDriver: true,
                }),
                Animated.timing(closeButtonAnim, {
                  toValue: 0,
                  duration: 250,
                  useNativeDriver: true,
                }),
              ]).start();
        }
      },
    }),
  ).current;

  const loadMeta = useCallback(async () => {
    try {
      setIsLoadingMenuData(true);

      const [
        storedName,
        storedRole,
        storedUnread,
        storedOnboarded,
        storedApproval,
        profilePic,
        storedPlan,
        storedVerifyAccess,
        storedAuthorizedAccess,
        paid,
      ] = await Promise.all([
        AsyncStorage.getItem("userName"),
        AsyncStorage.getItem("role"),
        AsyncStorage.getItem("unreadNotifications"),
        AsyncStorage.getItem("isOnboarded"),
        AsyncStorage.getItem("approval"),
        AsyncStorage.getItem("userProfilePic"),
        AsyncStorage.getItem("userPlan"),
        AsyncStorage.getItem("verfiy_update_access"),
        AsyncStorage.getItem("authorized_access"),
        AsyncStorage.getItem("isPaid"),
      ]);

      console.log('[TOPBAR] loadMeta - All stored values:', {
        storedRole,
        storedApproval,
        storedOnboarded,
        storedName,
        storedPlan,
      });

      const finalName = name || storedName || "User";

      if (
        storedApproval === "pending" &&
        (storedRole === "hods" || storedRole === "placeofficers")
      ) {
        setDisplayName(finalName);
        setRole(storedRole);
        setApproved(false);
        setIsLoadingMenuData(false);
        return;
      }

      setIsPaid(paid === "true");
      setDisplayName(finalName);
      setRole((storedRole || "students").toLowerCase());
      setUnreadCount(Number(storedUnread || 0));
      setOnboarded(storedOnboarded === "true");
      setApproved(storedApproval === "approved");
      setApprovalStatus(storedApproval);
      setUserPlan(storedPlan?.toLowerCase() || "college");
      setVerifyUpdateAccess(storedVerifyAccess === "true");

      if (storedAuthorizedAccess) {
        try {
          const authorizedAccess = JSON.parse(storedAuthorizedAccess);
          setAuthorizedAccessObj(authorizedAccess);
        } catch (e) {
          setAuthorizedAccessObj(null);
        }
      } else {
        setAuthorizedAccessObj(null);
      }

      if (profilePic && profilePic.trim()) {
        setProfilePicUrl(profilePic);
        setHasProfilePic(true);
      } else {
        setProfilePicUrl(null);
        setHasProfilePic(false);
      }

      setIsLoadingMenuData(false);
    } catch (err) {
      console.error("Topbar loadMeta error:", err.message);
      setIsLoadingMenuData(false);
    }
  }, [name]);

  useEffect(() => {
    if (isFirstLoadRef.current) {
      isFirstLoadRef.current = false;
      loadMeta();
    }

    const unreadSub = DeviceEventEmitter.addListener(
      "unreadCountChanged",
      (val) => {
        setUnreadCount(Number(val || 0));
      },
    );

    const logoutSub = DeviceEventEmitter.addListener("app-logout", () => {
      setDisplayName("User");
      setUnreadCount(0);
      setRole("students");
      setOnboarded(false);
      setApproved(false);
      setMenuVisible(false);
      setProfilePicUrl(null);
      setHasProfilePic(false);
      setVerifyUpdateAccess(false);
      setAuthorizedAccessObj(null);
      setIsOnOnboarding(false);
      setIsLoadingMenuData(true);
      isFirstLoadRef.current = true;
    });

    return () => {
      unreadSub.remove();
      logoutSub.remove();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      const isOnboardingPage =
        pathname.includes("Onboarding") || pathname === "/Onboarding";
      setIsOnOnboarding(isOnboardingPage);
    }, [pathname]),
  );

  const openMenu = () => {
    setMenuVisible(true);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.timing(closeButtonAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeMenu = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -screenWidth * 0.85,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(closeButtonAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => setMenuVisible(false));
  };

  const toggleMenu = () => (menuVisible ? closeMenu() : openMenu());

  const handleNavigation = useCallback(
    async (routeConfig) => {
      const route =
        typeof routeConfig === "string" ? routeConfig : routeConfig.pathname;
      const params =
        typeof routeConfig === "string"
          ? {}
          : await Promise.resolve(routeConfig.params || {});

      if (!pathname.includes(route)) {
        if (Object.keys(params).length > 0) {
          router.push({ pathname: route, params });
        } else {
          router.push(route);
        }
        closeMenu();
      }
    },
    [pathname, router],
  );

  const handleBackPress = useCallback(() => {
    if (menuVisible) {
      closeMenu();
      return true;
    }
    return false;
  }, [menuVisible]);

  useEffect(() => {
    const backSubscription = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBackPress,
    );

    return () => {
      backSubscription.remove();
    };
  }, [handleBackPress]);

  const handleProfilePress = () => {   
    // Prevent navigation if approval is in progress
    const statusLower = approvalStatus ? approvalStatus.toLowerCase().trim() : "";    
    if (statusLower === "inprogress" || statusLower === "in progress") {
  
      Alert.alert("Approval Pending", "Your profile is under review. Please wait for approval.");
      return;
    }
    if (!pathname.includes("Profile")) {
      if (role === "hods" || role === "placeofficers") {     
        return;
      }
      closeMenu();
      router.push({ pathname: "/Profile", params: { role } });
    }
  };

  const handleLogout = async () => {
    try {
      await StorageManager.removeItem("access_token").catch(() => {});
      await StorageManager.removeItem("refresh_token").catch(() => {});

      try {
        const savedPush = await AsyncStorage.getItem("fcm_token");
        if (savedPush) {
          try {
            const api = require("../lib/api");
            if (api && api.unregisterPushToken) {
              await api.unregisterPushToken(savedPush).catch(() => {});
            }
          } catch (e) {}
        }
      } catch (e) {}

      await AsyncStorage.clear();

      await EncryptedStorage.clear();

      try {
        const FastImage = require("react-native-fast-image");
        FastImage.clearMemoryCache && FastImage.clearMemoryCache();
        FastImage.clearDiskCache && FastImage.clearDiskCache();
      } catch (e) {}

      try {
        DeviceEventEmitter.removeAllListeners("unreadCountChanged");
        DeviceEventEmitter.removeAllListeners("app-logout");
      } catch (e) {}

      setDisplayName("User");
      setUnreadCount(0);
      setRole("students");
      setOnboarded(false);
      setApproved(false);
      setMenuVisible(false);
      setProfilePicUrl(null);
      setHasProfilePic(false);
      setVerifyUpdateAccess(false);
      setAuthorizedAccessObj(null);
      setIsOnOnboarding(false);
      setIsLoadingMenuData(true);
      setUserPlan("college");
      setIsPaid(false);
      setApprovalStatus(null);
      isFirstLoadRef.current = true;

      DeviceEventEmitter.emit("app-logout");
      router.replace("/Login");
    } catch (err) {
      try {
        await AsyncStorage.clear();
        await EncryptedStorage.clear();
        DeviceEventEmitter.emit("app-logout");
        DeviceEventEmitter.removeAllListeners("unreadCountChanged");
        DeviceEventEmitter.removeAllListeners("app-logout");
      } catch (e) {}

      Alert.alert(
        "Logout",
        "Your session has ended. Returning to login screen.",
        [{ text: "OK", onPress: () => router.replace("/Login") }],
      );
    }
  };

  const handleThemeToggle = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
    Animated.timing(rotateAnim, {
      toValue: rotateAnim._value + 1,
      duration: 600,
      easing: Easing.elastic(1.2),
      useNativeDriver: true,
    }).start();
    Animated.timing(themeSwitchAnim, {
      toValue: isDark ? 0 : 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
    toggleTheme();
  };

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const themeSwitchPosition = themeSwitchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 18],
  });

  const backdropOpacity = backdropAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.5],
  });

  const closeButtonOpacity = closeButtonAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0.5, 1],
  });

  const closeButtonScale = closeButtonAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    if (hour < 21) return "Good Evening";
    return "Good Night";
  };

  const getInitial = () => {
    return displayName ? displayName.charAt(0).toUpperCase() : "U";
  };

  const isPro = userPlan === "pro";

  const [deviceDark, setDeviceDark] = useState(
    Appearance.getColorScheme() === "dark",
  );

  useEffect(() => {
    const listener = Appearance.addChangeListener(({ colorScheme }) => {
      const isDeviceDark = colorScheme === "dark";
      setDeviceDark(isDeviceDark);

      if (isDark !== isDeviceDark) {
        const suggestedMode = isDeviceDark ? "Dark" : "Light";
        const currentMode = isDark ? "Dark" : "Light";

        Alert.alert(
          "Better Viewing Experience",
          `Your device is in ${suggestedMode} mode. For better view, switch your app to ${suggestedMode} mode.`,
          [
            {
              text: "Switch Now",
              onPress: () => {
                handleThemeToggle();
              },
              style: "default",
            },
            {
              text: "Later",
              onPress: () => {},
              style: "cancel",
            },
          ],
        );

        const dismissTimer = setTimeout(() => {}, 5000);

        return () => clearTimeout(dismissTimer);
      }
    });

    return () => {
      listener.remove();
    };
  }, [isDark]);

  const menuItems = useMemo(() => {
    if (isOnOnboarding) {
      return [];
    }

    if (role === "placeofficers") {
      return [
        {
          id: "students",
          label: "Students",
          icon: (isActive, theme) => (
            <MaterialIcons
              name="people"
              size={17}
              color={isActive ? theme.accent : theme.textLight}
            />
          ),
          route: "/Students",
          disabled: pathname.includes("Students"),
        },
        {
          id: "analytics",
          label: "Analytics",
          icon: (isActive, theme) => (
            <MaterialIcons
              name="analytics"
              size={17}
              color={isActive ? theme.accent : theme.textLight}
            />
          ),
          route: "Analytics",
          disabled: pathname.includes("Analytics"),
        },
      ];
    }

    if (role === "hods") {
      return [
        {
          id: "dashboard",
          label: "Dashboard",
          icon: (isActive, theme) => (
            <MaterialIcons
              name="dashboard"
              size={17}
              color={isActive ? theme.accent : theme.textLight}
            />
          ),
          route: "/(Head_of_Department)/hod_profile",
          disabled: pathname.includes("hod_profile"),
        },
        {
          id: "students",
          label: "Students",
          icon: (isActive, theme) => (
            <MaterialIcons
              name="people"
              size={17}
              color={isActive ? theme.accent : theme.textLight}
            />
          ),
          route: "/(Placement_Officer)/Students",
          params: AsyncStorage.getItem("department").then((dept) => ({
            department: dept,
          })),
          disabled: pathname.includes("Students"),
        },
      ];
    }

    if (approved) {
      const items = [
        {
          id: "tests",
          label: "Tests",
          icon: (isActive, theme) => (
            <MaterialIcons
              name="assignment"
              size={17}
              color={isActive ? theme.accent : theme.textLight}
            />
          ),
          route: "Test",
          disabled: pathname.includes("Test"),
        },
        {
          id: "results",
          label: "Results",
          icon: (isActive, theme) => (
            <MaterialIcons
              name="assessment"
              size={17}
              color={isActive ? theme.accent : theme.textLight}
            />
          ),
          route: "Results",
          disabled: pathname.includes("Results"),
        },
        {
          id: "profile",
          label: "Profile",
          icon: (isActive, theme) => (
            <MaterialIcons
              name="person-outline"
              size={17}
              color={isActive ? theme.accent : theme.textLight}
            />
          ),
          route: "/Profile",
          disabled: pathname.includes("Profile"),
        },
      ];

      if (verifyUpdateAccess) {
        items.push({
          id: "updates",
          label: "Updates",
          icon: (isActive, theme) => (
            <MaterialIcons
              name="update"
              size={17}
              color={theme.accent} // Use accent for icon
            />
          ),
          route: "/(student)/class_moniter",
          disabled: pathname.includes("class_moniter"),
          specialBg: pathname.includes("class_moniter")
            ? isDark
              ? theme.background // or theme.card for a subtle highlight
              : theme.accent + "10" // light accent background
            : isDark
              ? theme.background
              : theme.accent + "10",
          borderLeft: true,
          borderColor: theme.accent,
          backgroundColor: isDark ? theme.background : theme.accent + "10",
          subtitle: "Pending Review",
          subtitleColor: theme.accent,
        });
      }

      if (
        authorizedAccessObj?.access === true ||
        authorizedAccessObj?.access === "true"
      ) {
        items.push({
          id: "approves",
          label: "Approves",
          icon: (isActive, theme) => (
            <MaterialIcons
              name="verified-user"
              size={17}
              color={theme.success || theme.accent}
            />
          ),
          route: "/(student)/Authorized_Student",
          disabled: pathname.includes("Authorized_Student"),
          specialBg: pathname.includes("Authorized_Student")
            ? isDark
              ? theme.background // or theme.card
              : theme.success
                ? theme.success + "10"
                : theme.accent + "10"
            : isDark
              ? theme.background
              : theme.success
                ? theme.success + "10"
                : theme.accent + "10",
          borderLeft: true,
          borderColor: theme.success || theme.accent,
          backgroundColor: isDark
            ? theme.background
            : theme.success
              ? theme.success + "10"
              : theme.accent + "10",
          subtitle: "Student Authorization",
          subtitleColor: theme.success || theme.accent,
        });
      }

      return items;
    }

    return [];
  }, [
    role,
    approved,
    pathname,
    verifyUpdateAccess,
    authorizedAccessObj,
    isOnOnboarding,
  ]);

  const getItemLayout = useCallback(
    (data, index) => ({
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index,
      index,
    }),
    [],
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <View
      style={{ position: "relative", zIndex: 100 }}
      {...panResponder.panHandlers}
    >
      {/* Backdrop */}
      {menuVisible && (
        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "#000",
            opacity: backdropOpacity,
            zIndex: 99,
            height: screenHeight,
          }}
          pointerEvents={menuVisible ? "auto" : "none"}
        >
          <TouchableOpacity
            style={{ flex: 1 }}
            onPress={closeMenu}
            activeOpacity={1}
          />
        </Animated.View>
      )}

      {/* Side Menu */}
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: screenWidth * 0.85,
          height: screenHeight,
          backgroundColor: theme.background,
          transform: [{ translateX: slideAnim }],
          zIndex: 100,
          elevation: 10,
          borderRightWidth: 1,
          borderRightColor: theme.border,
        }}
        pointerEvents="box-none"
      >
        <View style={{ flex: 1 }} pointerEvents="auto">
          {/* ScrollView for menu content */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              flexGrow: 1,
              paddingBottom: insets.bottom + 200,
            }}
            showsVerticalScrollIndicator={true}
            bounces={true}
            nestedScrollEnabled={true}
            keyboardShouldPersistTaps="handled"
            scrollEnabled={true}
          >
            {/* Menu Header */}
            <View
              style={{
                paddingTop: insets.top + 16,
                paddingHorizontal: 20,
                paddingBottom: 16,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <View>
                  <Text
                    style={{
                      fontSize: 22,
                      fontWeight: "800",
                      color: theme.text,
                      letterSpacing: 0.5,
                    }}
                  >
                    Placely
                  </Text>
                </View>

                <Animated.View
                  style={{
                    opacity: closeButtonOpacity,
                    transform: [{ scale: closeButtonScale }],
                  }}
                >
                  <TouchableOpacity
                    onPress={closeMenu}
                    activeOpacity={0.7}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: theme.card,
                      justifyContent: "center",
                      alignItems: "center",
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  >
                    <MaterialIcons
                      name="arrow-back"
                      size={18}
                      color={theme.text}
                    />
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </View>

            {/* User Profile Section */}
            {!isOnOnboarding && (
              <View
                style={{
                  paddingHorizontal: 20,
                  paddingVertical: 14,
                }}
              >
                <TouchableOpacity
                  onPress={handleProfilePress}
                  disabled={role === "placeofficers" || role === "hods" || (approvalStatus && (approvalStatus.toLowerCase().trim() === "inprogress" || approvalStatus.toLowerCase().trim() === "in progress"))}
                  activeOpacity={
                    role === "placeofficers" || role === "hods" || (approvalStatus && (approvalStatus.toLowerCase().trim() === "inprogress" || approvalStatus.toLowerCase().trim() === "in progress")) ? 1 : 0.7
                  }
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: theme.card,
                    borderRadius: 14,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: isPro ? "#FDE68A" : theme.border,
                    gap: 12,
                  }}
                >
                  {/* Avatar */}
                  {isPro ? (
                    <ProAvatar
                      uri={profilePicUrl}
                      size={44}
                      colors={[
                        "#ff6ec4",
                        "#7873f5",
                        "#4ade80",
                        "#facc15",
                        "#fb7185",
                      ]}
                    />
                  ) : (
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: `${theme.accent}12`,
                        borderWidth: 2,
                        borderColor: `${theme.accent}25`,
                        justifyContent: "center",
                        alignItems: "center",
                        overflow: "hidden",
                      }}
                    >
                      {hasProfilePic && profilePicUrl ? (
                        <Image
                          source={{ uri: profilePicUrl }}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 22,
                          }}
                          onError={() => setHasProfilePic(false)}
                        />
                      ) : (
                        <Text
                          style={{
                            fontSize: 20,
                            fontWeight: "700",
                            color: theme.accent,
                          }}
                        >
                          {getInitial()}
                        </Text>
                      )}
                    </View>
                  )}

                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                        marginBottom: 2,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: "600",
                          color: theme.text,
                          letterSpacing: 0.1,
                        }}
                        numberOfLines={1}
                      >
                        {displayName}
                      </Text>
                      {isPro && (
                        <View
                          style={{
                            backgroundColor: "#FEF3C7",
                            paddingHorizontal: 5,
                            paddingVertical: 1,
                            borderRadius: 4,
                            borderWidth: 1,
                            borderColor: "#FDE68A",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 9,
                              fontWeight: "700",
                              color: "#D97706",
                            }}
                          >
                            PRO
                          </Text>
                        </View>
                      )}
                    </View>
                    {role !== "placeofficers" && role !== "hods" && (
                      <Text
                        style={{
                          fontSize: 11,
                          color: theme.textLight,
                          fontWeight: "500",
                        }}
                      >
                        {isPro ? "Premium Member" : "Standard Member"}
                      </Text>
                    )}
                  </View>

                  {role !== "placeofficers" && role !== "hods" && (
                    <MaterialIcons
                      name="chevron-right"
                      size={20}
                      color={theme.textLight}
                    />
                  )}
                </TouchableOpacity>

                {/* Subscribe / Access More */}
                {role !== "placeofficers" && role !== "hods" && (
                  <TouchableOpacity
                    onPress={() => {
                      alert("will be available soon");
                      closeMenu();
                    }}
                    activeOpacity={0.7}
                    style={{
                      marginTop: 10,
                      paddingVertical: 11,
                      paddingHorizontal: 14,
                      borderRadius: 10,
                      backgroundColor: theme.card,
                      borderWidth: 1,
                      borderColor: theme.border,
                      alignItems: "center",
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <MaterialIcons
                      name={isPro ? "check-circle" : "star-outline"}
                      size={15}
                      color={isPro ? "#16A34A" : theme.accent}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: isPro ? "#16A34A" : theme.accent,
                      }}
                    >
                      {isPro ? "Features Accessed" : "Access More "}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Divider */}
            <View
              style={{
                height: 1,
                backgroundColor: theme.border,
                marginHorizontal: 20,
              }}
            />

            {/* Navigation label */}
            {menuItems.length > 0 && (
              <View
                style={{
                  paddingHorizontal: 20,
                  paddingTop: 16,
                  paddingBottom: 6,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    color: theme.textLight,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                  }}
                >
                  Navigation
                </Text>
              </View>
            )}

            {/* Menu Items Section */}
            <View
              style={{
                paddingHorizontal: 20,
                paddingVertical: 4,
                flex: 1,
              }}
            >
              {approved && !isOnOnboarding ? (
                <>
                  {(isLoadingMenuData ? [{}, {}, {}] : menuItems).map(
                    (item, index) => {
                      if (isLoadingMenuData) {
                        return (
                          <SkeletonMenuItem
                            key={`skeleton-${index}`}
                            theme={theme}
                          />
                        );
                      }
                      return (
                        <MenuItem
                          key={item.id}
                          item={item}
                          onPress={handleNavigation}
                          isActive={pathname.includes(
                            item.route.split("/").pop(),
                          )}
                          theme={theme}
                          isDark={isDark}
                        />
                      );
                    },
                  )}
                </>
              ) : role === "placeofficers" || role === "hods" ? (
                <>
                  {(isLoadingMenuData ? [{}, {}, {}] : menuItems).map(
                    (item, index) => {
                      if (isLoadingMenuData) {
                        return (
                          <SkeletonMenuItem
                            key={`skeleton-${index}`}
                            theme={theme}
                          />
                        );
                      }
                      return (
                        <MenuItem
                          key={item.id}
                          item={item}
                          onPress={handleNavigation}
                          isActive={pathname.includes(
                            item.route.split("/").pop(),
                          )}
                          theme={theme}
                        />
                      );
                    },
                  )}
                </>
              ) : (
                <View
                  style={{
                    backgroundColor: theme.card,
                    borderRadius: 12,
                    padding: 20,
                    alignItems: "center",
                    marginVertical: 10,
                    borderWidth: 1,
                    borderColor: theme.border,
                  }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: theme.background,
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: 12,
                    }}
                  >
                    <MaterialIcons
                      name={isOnOnboarding ? "person-add" : "hourglass-empty"}
                      size={22}
                      color={theme.textLight}
                    />
                  </View>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "600",
                      color: theme.text,
                      textAlign: "center",
                      marginBottom: 4,
                    }}
                  >
                    {isOnOnboarding
                      ? "Complete Your Profile"
                      : "Approval Pending"}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: theme.textLight,
                      textAlign: "center",
                      lineHeight: 17,
                    }}
                  >
                    {isOnOnboarding
                      ? "Fill in your details to unlock all features"
                      : "Waiting for admin approval to access all features"}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Bottom Section - Fixed */}
          <View
            style={{
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: insets.bottom + 16,
              borderTopWidth: 1,
              borderTopColor: theme.border,
              backgroundColor: theme.background,
            }}
          >
            {/* Theme Toggle */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 10,
                backgroundColor: theme.card,
                borderRadius: 10,
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <MaterialIcons
                  name={isDark ? "dark-mode" : "light-mode"}
                  size={18}
                  color={theme.accent}
                />
                <Text
                  style={{
                    fontSize: 13,
                    color: theme.text,
                    fontWeight: "600",
                  }}
                >
                  {isDark ? "Dark Mode" : "Light Mode"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleThemeToggle}
                activeOpacity={0.7}
                style={{
                  width: 46,
                  height: 26,
                  borderRadius: 13,
                  backgroundColor: isDark
                    ? `${theme.border}40`
                    : `${theme.accent}20`,
                  padding: 2,
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: isDark ? theme.border : `${theme.accent}30`,
                }}
              >
                <Animated.View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    backgroundColor: isDark ? "#FFFFFF" : theme.accent,
                    transform: [{ translateX: themeSwitchPosition }],
                  }}
                />
              </TouchableOpacity>
            </View>

            {/* Logout Button */}
            <TouchableOpacity
              onPress={handleLogout}
              activeOpacity={0.7}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                paddingVertical: 12,
                backgroundColor: "transparent",
                borderRadius: 10,
                borderWidth: 1,
                borderColor: "#FECACA",
                gap: 8,
              }}
            >
              <MaterialIcons name="logout" size={16} color="#DC2626" />
              <Text
                style={{
                  fontSize: 13,
                  color: "#DC2626",
                  fontWeight: "600",
                }}
              >
                Log Out
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      {/* ========== MAIN TOPBAR ========== */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingTop: insets.top + 8,
          paddingBottom: 12,
          backgroundColor: theme.card,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
        }}
      >
        {/* Left: Menu toggle */}
        <TouchableOpacity
          onPress={toggleMenu}
          activeOpacity={0.7}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          {isPro ? (
            <ProAvatar
              uri={profilePicUrl}
              size={38}
              colors={["#ff6ec4", "#7873f5", "#4ade80", "#facc15", "#fb7185"]}
            />
          ) : (
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: `${theme.accent}12`,
                borderWidth: 1.5,
                borderColor: `${theme.accent}25`,
                justifyContent: "center",
                alignItems: "center",
                overflow: "hidden",
              }}
            >
              {hasProfilePic && profilePicUrl ? (
                <Image
                  source={{ uri: profilePicUrl }}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                  }}
                  onError={() => {
                    setHasProfilePic(false);
                  }}
                />
              ) : (
                <Text
                  style={{
                    fontSize: 17,
                    fontWeight: "700",
                    color: theme.accent,
                  }}
                >
                  {getInitial()}
                </Text>
              )}
            </View>
          )}
        </TouchableOpacity>

        {/* Center: Greeting - CENTERED */}
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 11,
              color: theme.textLight,
              fontWeight: "500",
              letterSpacing: 0.3,
            }}
          >
            {getGreeting()}
          </Text>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              color: theme.text,
              letterSpacing: 0.1,
            }}
            numberOfLines={1}
          >
            {displayName?.split(" ")[0]}
          </Text>
        </View>

        {/* Right: Notifications */}
        {role !== "placeofficers" && role !== "hods" && (
          <TouchableOpacity
            onPress={() => handleNavigation("Notification")}
            disabled={role !== "placeofficers" && (!approved || !onboarded)}
            activeOpacity={0.7}
            style={{
              position: "relative",
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: theme.background,
              justifyContent: "center",
              alignItems: "center",
              borderWidth: 1,
              borderColor: theme.border,
              opacity:
                role !== "placeofficers" && (!approved || !onboarded) ? 0.4 : 1,
            }}
          >
            <MaterialIcons
              name="notifications-none"
              size={22}
              color={theme.text}
            />

            {unreadCount > 0 && approved && onboarded && (
              <View
                style={{
                  position: "absolute",
                  top: 6,
                  right: 6,
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: "#DC2626",
                  justifyContent: "center",
                  alignItems: "center",
                  borderWidth: 1.5,
                  borderColor: theme.card,
                }}
              >
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontSize: 9,
                    fontWeight: "700",
                  }}
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default React.memo(Topbar);
