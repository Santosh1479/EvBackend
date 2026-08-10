import React, { useEffect, useState, useRef } from 'react';
import {Image,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import StorageManager from '../utils/StorageManager';
import { useTheme } from '../context/ThemeContext';
import { logEvent } from '../utils/analytics';
import '../global.css';

const { width, height } = Dimensions.get('window');

export default function Index() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const [isLoading, setIsLoading] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const buttonAnim = useRef(new Animated.Value(0)).current;
  const dotAnim1 = useRef(new Animated.Value(0.3)).current;
  const dotAnim2 = useRef(new Animated.Value(0.3)).current;
  const dotAnim3 = useRef(new Animated.Value(0.3)).current;

useEffect(() => {
  (async () => {
    // Log app start
    await logEvent('app_start', {
      timestamp: new Date().toISOString(),
    });
    checkTokenAndRedirect();
  })();
}, [theme]);

  useEffect(() => {
    if (!isLoading) {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.spring(logoScale, {
            toValue: 1,
            friction: 6,
            tension: 40,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(buttonAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }
  }, [isLoading]);

  useEffect(() => {
    const animateDots = () => {
      const createPulse = (anim, delay) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(anim, {
              toValue: 0.8,
              duration: 1500,
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0.3,
              duration: 1500,
              useNativeDriver: true,
            }),
          ])
        );

      createPulse(dotAnim1, 0).start();
      createPulse(dotAnim2, 500).start();
      createPulse(dotAnim3, 1000).start();
    };

    if (!isLoading) animateDots();
  }, [isLoading]);

  const checkTokenAndRedirect = async () => {
    try {
      const token = await StorageManager.getItem('access_token');
      if (token) {
        router.replace('/Login');
      }
    } catch (error) {
      console.error('Error checking token:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetStarted = () => {
    router.push('/Login?role=Student');
  };

  if (isLoading) {
    return (
      <View
        className="flex-1 justify-center items-center"
        style={{ backgroundColor: theme.background }}
      >
        <StatusBar
          barStyle={
            theme.background === '#FFFFFF' ? 'dark-content' : 'light-content'
          }
        />
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar
        barStyle={
          theme.background === '#FFFFFF' ? 'dark-content' : 'light-content'
        }
      />

      {/* Decorative Background Elements */}
      <Animated.View
        style={{
          position: 'absolute',
          top: height * 0.08,
          right: width * 0.1,
          width: 120,
          height: 120,
          borderRadius: 60,
          backgroundColor: theme.accent,
          opacity: dotAnim1,
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          top: height * 0.15,
          left: -30,
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: theme.primary,
          opacity: dotAnim2,
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          bottom: height * 0.2,
          right: -20,
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: theme.accent,
          opacity: dotAnim3,
        }}
      />

      {/* Main Content */}
      <View className="flex-1 justify-center items-center px-6">
        {/* Logo Section */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ scale: logoScale }],
            marginBottom: 48,
            alignItems: 'center',
          }}
        >
          {/* Logo Icon */}
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 24,
              backgroundColor: isDark ? theme.black: theme.accent,
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 20,
              shadowColor: theme.accent,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.35,
              shadowRadius: 16,
              elevation: 12,
            }}
          >
              <Image 
  source={require("../icons/playstore.png")}
  style={{ width: 80, height: 80, resizeMode: "contain",borderRadius: 24 }}
/>
          </View>

          <Text
            style={{
              fontSize: 38,
              fontWeight: '800',
              color: theme.accent,
              letterSpacing: 1.5,
              marginBottom: 8,
            }}
          >
            Placely
          </Text>

          {/* Decorative Line */}
          <View
            style={{
              width: 40,
              height: 3,
              borderRadius: 2,
              backgroundColor: theme.accent,
              marginBottom: 16,
              opacity: 0.6,
            }}
          />

          <Text
            style={{
              fontSize: 16,
              color: theme.textLight,
              textAlign: 'center',
              lineHeight: 24,
              letterSpacing: 0.5,
              fontWeight: '400',
            }}
          >
            Your Campus. Smarter & Simpler
          </Text>
        </Animated.View>

        {/* Card Section */}
        <Animated.View
          style={{
            width: '100%',
            maxWidth: 360,
            opacity: buttonAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          <View
            style={{
              backgroundColor: theme.card,
              borderRadius: 20,
              padding: 28,
              shadowColor: theme.shadow,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.15,
              shadowRadius: 24,
              elevation: 8,
              borderWidth: 1,
              borderColor: theme.border
                ? theme.border + '30'
                : 'rgba(0,0,0,0.05)',
            }}
          >
            {/* Feature Highlights */}
            <View style={{ marginBottom: 24 }}>
              {[
                { icon: '📋', label: 'Track placement drives effortlessly' },
                { icon: '🔔', label: 'Get real-time notifications' },
                { icon: '📊', label: 'Monitor your application status' },
              ].map((item, index) => (
                <View
                  key={index}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginBottom: index < 2 ? 14 : 0,
                    paddingVertical: 4,
                  }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: theme.accent + '15',
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginRight: 14,
                    }}
                  >
                    <Text style={{ fontSize: 16 }}>{item.icon}</Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 14,
                      color: theme.textLight,
                      fontWeight: '500',
                      flex: 1,
                      lineHeight: 20,
                    }}
                  >
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>

            {/* Divider */}
            <View
              style={{
                height: 1,
                backgroundColor: theme.border
                  ? theme.border + '40'
                  : 'rgba(0,0,0,0.08)',
                marginBottom: 24,
              }}
            />

            {/* Get Started Button */}
            <TouchableOpacity
              onPress={handleGetStarted}
              activeOpacity={0.85}
              style={{
                width: '100%',
                paddingVertical: 16,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isDark ? theme.black: theme.accent,
                shadowColor: theme.accent,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 6,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: '#FFFFFF',
                  letterSpacing: 0.8,
                }}
              >
                Get Started
              </Text>
            </TouchableOpacity>

            <Text
              style={{
                marginTop: 14,
                fontSize: 12,
                textAlign: 'center',
                color: theme.textLight,
                opacity: 0.7,
                lineHeight: 18,
              }}
            >
              Click "Get Started" to go to the login page.
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* Footer */}
      <View
        style={{
          paddingBottom: 32,
          paddingHorizontal: 24,
          alignItems: 'center',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 6,
          }}
        >
          <View
            style={{
              width: 16,
              height: 2,
              borderRadius: 1,
              backgroundColor: theme.textLight,
              opacity: 0.3,
              marginRight: 10,
            }}
          />
          <Text
            style={{
              fontSize: 11,
              color: theme.textLight,
              opacity: 0.5,
              fontWeight: '500',
              letterSpacing: 0.5,
            }}
          >
            Copyright © 2025 Placely. All rights reserved.
          </Text>
          <View
            style={{
              width: 16,
              height: 2,
              borderRadius: 1,
              backgroundColor: theme.textLight,
              opacity: 0.3,
              marginLeft: 10,
            }}
          />
        </View>
      </View>
    </View>
  );
}