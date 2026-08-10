import React, { useEffect, useRef, useCallback, useMemo } from 'react';
import { View, Animated, StyleSheet, Easing, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import StorageManager from '../utils/StorageManager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useTheme } from '../context/ThemeContext';
import { apiClient } from '../lib/api';
import * as Haptics from 'expo-haptics';

export default function SplashScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  //  Animation refs
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  //  Control refs
  const animationsRef = useRef([]);
  const hasNavigatedRef = useRef(false);
  const mounted = useRef(true);

  //  OPTIMIZED: Memoized interpolations
  const rotation = useMemo(
    () =>
      rotateAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
      }),
    [rotateAnim]
  );

  //  OPTIMIZED: Faster, smoother animations
  const startAnimations = useCallback(() => {
    // Fade in animation
    const fadeIn = Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    // Scale animation - faster and smoother
    const scaleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.2,
          duration: 600,
          easing: Easing.bezier(0.4, 0.0, 0.2, 1), // Material Design easing
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          useNativeDriver: true,
        }),
      ])
    );

    // Rotation animation - smoother
    const rotateLoop = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    // Store animations for cleanup
    animationsRef.current = [fadeIn, scaleLoop, rotateLoop];

    // Start all animations
    fadeIn.start();
    scaleLoop.start();
    rotateLoop.start();
  }, [fadeAnim, scaleAnim, rotateAnim]);

  //  OPTIMIZED: Stop all animations before navigation
  const stopAnimations = useCallback(() => {
    animationsRef.current.forEach((anim) => {
      if (anim && anim.stop) {
        anim.stop();
      }
    });
    animationsRef.current = [];
  }, []);

  //  OPTIMIZED: Navigate with haptic feedback and cleanup
  const navigateToRoute = useCallback(
    async (route) => {
      if (hasNavigatedRef.current || !mounted.current) return;
      hasNavigatedRef.current = true;

      // Stop animations immediately for faster feel
      stopAnimations();

      // Subtle haptic feedback for modern feel
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (e) {
        // Silent fail on unsupported devices
      }

      // Smooth fade out before navigation
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start(() => {
        if (mounted.current) {
          router.replace(route);
        }
      });
    },
    [router, stopAnimations, fadeAnim]
  );

  //  OPTIMIZED: Parallel storage reads for faster loading
  const getStorageData = useCallback(async () => {
    try {
      const [token, role, isOnboarded, approval] = await Promise.all([
        StorageManager.getItem('access_token'),
        AsyncStorage.getItem('role'),
        AsyncStorage.getItem('isOnboarded'),
        AsyncStorage.getItem('approval'),
      ]);

      return { token, role, isOnboarded, approval };
    } catch (error) {
      console.error('❌ Error reading storage:', error);
      return { token: null, role: null, isOnboarded: null, approval: null };
    }
  }, []);

  //  OPTIMIZED: Clear storage with parallel operations
  const clearStorageAndGoToLogin = useCallback(async () => {
    if (hasNavigatedRef.current) return;

    try {
      await Promise.all([
        StorageManager.removeItem('access_token'),
        StorageManager.removeItem('refresh_token'),
        AsyncStorage.multiRemove(['role', 'approval', 'name', 'isOnboarded']),
      ]);
    } catch (err) {
      console.error('❌ Error clearing storage:', err.message);
    }

    navigateToRoute('/Login');
  }, [navigateToRoute]);

  //  OPTIMIZED: Faster token verification with timeout
  const verifyToken = useCallback(async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

    try {
      const response = await apiClient.get('/verify-token', {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      return response.status === 200;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        console.log('⚠️ Token verification timed out');
      }
      return false;
    }
  }, []);

  //  OPTIMIZED: Main login check with parallel operations
  const checkLogin = useCallback(async () => {
    try {
      // Get storage data
      const { token, role, isOnboarded, approval } = await getStorageData();

      // NO TOKEN - Go to Login immediately
      if (!token) {
        navigateToRoute('/Login');
        return;
      }

      // VERIFY TOKEN
      const isValid = await verifyToken();

      if (!isValid) {
        clearStorageAndGoToLogin();
        return;
      }

      //  ROLE-BASED NAVIGATION - Optimized with early returns
      if (role === 'students') {
        // PRIORITY 1: Student is NOT onboarded
        if (isOnboarded !== 'true') {
          navigateToRoute('/(student)/Onboarding');
          return;
        }

        // PRIORITY 2: Student is onboarded but NOT approved/verified
        if (approval !== 'approved') {
          navigateToRoute('/(student)/NotVerified');
          return;
        }

        // PRIORITY 3: Student is fully verified - Go to home
        navigateToRoute('/(student)/home');
        return;
      }

      if (role === 'hods') {
        navigateToRoute('/(Head_of_Department)/hod_profile');
        return;
      }

      if (role === 'placeofficers') {
        navigateToRoute('/(Placement_Officer)/PlaceOffice_home');
        return;
      }

      if (role === 'admin') {
        navigateToRoute('/(Admin)/adminHome');
        return;
      }

      // Unknown role - clear and go to login
      clearStorageAndGoToLogin();
    } catch (error) {
      console.error('❌ Error in checkLogin:', error);
      clearStorageAndGoToLogin();
    }
  }, [getStorageData, verifyToken, navigateToRoute, clearStorageAndGoToLogin]);

  //  OPTIMIZED: Handle back button press
  const handleBackPress = useCallback(() => {
    // Prevent going back from splash screen
    return true;
  }, []);

  //  Main effect - start animations and check login
  useEffect(() => {
    mounted.current = true;

    // Start animations immediately
    startAnimations();

    // Check login after short delay for smooth animation start
    const loginCheckTimeout = setTimeout(() => {
      if (mounted.current) {
        checkLogin();
      }
    }, 100);

    // Handle back button
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress
    );

    return () => {
      mounted.current = false;
      clearTimeout(loginCheckTimeout);
      backHandler.remove();
      stopAnimations();
    };
  }, [startAnimations, checkLogin, handleBackPress, stopAnimations]);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}
    >
      {/*  Animated container for smooth transitions */}
      <Animated.View
        style={{
          opacity: fadeAnim,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Outer rotating ring */}
        <Animated.View
          style={{
            width: 120,
            height: 120,
            borderWidth: 8,
            borderColor: theme.primary,
            borderRadius: 60,
            position: 'absolute',
            transform: [{ rotate: rotation }],
            opacity: 0.6,
          }}
        />

        {/* Inner pulsing circle */}
        <Animated.View
          style={{
            width: 70,
            height: 70,
            backgroundColor: theme.primary,
            borderRadius: 35,
            transform: [{ scale: scaleAnim }],
            shadowColor: theme.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          }}
        />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});