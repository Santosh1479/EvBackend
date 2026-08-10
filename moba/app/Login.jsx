import React, { useState, useEffect, useRef } from "react";
import {Image,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import StorageManager from "../utils/StorageManager";
import { useRouter } from "expo-router";
import { useTheme } from "../context/ThemeContext";
import { loginUser, apiClient } from "../lib/api";
import "../global.css";
import * as Notifications from "expo-notifications";
import { logEvent } from '../utils/analytics';
import { Eye, EyeOff, ChevronDown, ChevronUp, Mail, Lock, Shield, UserCircle, Briefcase, GraduationCap } from "lucide-react-native";

import {
  handleApiError,
  handleUploadError,
  getErrorMessage,
  mapErrorToStatus,
} from "../utils/showToast";
import { useGlobalError } from "./_layout";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function Login() {
  const navigation = useNavigation();
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { setGlobalError } = useGlobalError();

  const [role, setRole] = useState("students");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("info");
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const cardSlide = useRef(new Animated.Value(30)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const dropdownAnim = useRef(new Animated.Value(0)).current;

  const roles = [
    { value: "students", label: "Student", icon: GraduationCap, sublabel: "Access your placement dashboard" },
    { value: "hods", label: "Dept. Placement Coordinator", icon: UserCircle, sublabel: "Manage department placements" },
    { value: "placeofficers", label: "Placement Officer", icon: Briefcase, sublabel: "Oversee placement drives" },
  ];

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, { toValue: 1, tension: 50, friction: 8, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(cardSlide, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  // Dropdown animation
  useEffect(() => {
    Animated.timing(dropdownAnim, {
      toValue: showRoleDropdown ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [showRoleDropdown]);

  const showToast = (message, type = "info") => {
    setToastMessage(message);
    setToastType(type);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 500,
      useNativeDriver: true,
    }).start();

    // Auto-hide after 3 seconds
    setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setToastMessage(""));
    }, 3000);
  };

  useEffect(() => {
    checkExistingLogin();
  }, []);

  const checkExistingLogin = async () => {
    try {
      const token = await StorageManager.getItem("access_token");
      const storedRole = await AsyncStorage.getItem("role");
      const approval = await AsyncStorage.getItem("approval");

      if (token && storedRole) {
        if (storedRole === "students") {
          router.replace(
            approval === "approved"
              ? "/(student)/home"
              : "/(student)/NotVerified"
          );
        } else if (storedRole === "hods") {
          router.replace("/(Head_of_Department)/hod_profile");
        } else if (storedRole === "placeofficers") {
          router.replace("/(Placement_Officer)/PlaceOffice_home");
        } else if (storedRole === "admin") {
          router.replace("/(Admin)/adminHome");
        }
      }
    } catch (error) {
      console.warn('[LOGIN] Check existing login failed:', error);
    }
  };

  const registerFcmToken = async (identifier, userRole, meta = {}) => {
    try {
      console.log('[FCM] Starting FCM registration:', { identifier, userRole, meta });
      
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        console.warn('[FCM] Permission not granted:', status);
        return false;
      }

      // Always fetch the current device token first, then compare with stored value.
      const { data: fcmToken } = await Notifications.getDevicePushTokenAsync();
      if (!fcmToken) {
        console.warn('[FCM] No FCM token received from Notifications API');
        return false;
      }
      
      console.log('[FCM] Token fetched:', fcmToken);

      const storedToken = await AsyncStorage.getItem("fcm_token");
      // If the token hasn't changed, skip the backend call. Otherwise update backend and storage.
      if (storedToken && storedToken === fcmToken) {
        console.log('[FCM] Token unchanged, skipping backend call');
        return true;
      }

      let endpoint = "/students/fcm-token";
      if (userRole === "hods") endpoint = "/hods/fcm-token";
      else if (userRole === "placeofficers") endpoint = "/placeofficers/fcm-token";

      const payload = {
        fcmToken,
        collegeId: meta.collegeId || meta.collegecode || null,
        semester: meta.semester || null,
        department: meta.department || null
      };

      console.log('[FCM] Sending to:', endpoint, 'with payload:', payload);

      try {
        const response = await apiClient.post(endpoint, payload);
        console.log('[FCM] ✓ Backend response:', response.data);
        
        await AsyncStorage.setItem("fcm_token", fcmToken);
        console.log('[FCM] ✓ Token saved to AsyncStorage');
        return true;
      } catch (backendError) {
        console.error('[FCM] Backend error:', {
          status: backendError.response?.status,
          message: backendError.response?.data?.message || backendError.message,
        });
        await AsyncStorage.setItem("fcm_token", fcmToken);
        return false;
      }
    } catch (error) {
      console.error('[FCM] Registration error:', error.message);
      return false;
    }
  };

  const animateButtonPress = () => {
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.96, duration: 100, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
  };

  const handleLogin = async () => {
    if (!email || !password) {
      showToast("Please fill all fields", "error");
      return;
    }

    animateButtonPress();
    setLoading(true);
    let profileData = null;

    try {
      showToast("Logging in...", "info");

      const data = await loginUser(email, password, role);

      if (!data?.accessToken) {
        showToast(data?.message || "Login failed", "error");
        setLoading(false);
        return;
      }

      await AsyncStorage.setItem("role", role);
      
      // ✅ Store approval status from login response immediately
      if (data?.student?.approval) {
        await AsyncStorage.setItem("approval", data.student.approval);
      }

      if (role === "students") {
        try {
          showToast("Loading your profile...", "info");
          const response = await apiClient.get("/students/profile");
          profileData = response.data;
          console.log("Profile data loaded:", profileData);

          if (!profileData.usn || !profileData.email) {
            throw new Error("Profile missing required fields");
          }

          try {
            await AsyncStorage.setItem("cachedStudentProfile", JSON.stringify(profileData));
          } catch (e) {}

          await AsyncStorage.setItem("userUSN", profileData.usn);
          await AsyncStorage.setItem("userPlan", profileData.plan || "college");
          await AsyncStorage.setItem("userName", profileData.name || "User");
          await AsyncStorage.setItem("userEmail", profileData.email);
          await AsyncStorage.setItem("userPhone", profileData.phone || "");
          await AsyncStorage.setItem("userDepartment", profileData.department || "");
          await AsyncStorage.setItem("approval", profileData.approval || "inprogress");
          await AsyncStorage.setItem("isOnboarded", profileData.onboarded ? "true" : "false");

          if (profileData.authorized_access) {
            await AsyncStorage.setItem("authorized_access", JSON.stringify(profileData.authorized_access));
          }
          if (profileData.verfiy_update_access) {
            await AsyncStorage.setItem("verfiy_update_access", "true");
          }
          if (profileData.profilePic) {
            await AsyncStorage.setItem("userProfilePic", profileData.profilePic);
          }

          if (profileData.approval !== "approved") {
            showToast("Your account is pending approval", "info");
            setTimeout(() => { router.replace("/(student)/NotVerified"); setLoading(false); }, 500);
          } else if (!profileData.onboarded) {
            showToast("Welcome! Let's complete your profile", "success");
            setTimeout(() => { router.replace("/Onboarding"); setLoading(false); }, 500);
          } else {
            // ✅ Analytics: Log successful login for students
            await logEvent('login_success', {
              role: 'student',
              semester: profileData.currentSemester || 'unknown',
              department: profileData.department || 'unknown',
              college:profileData.collegeCode||'unknown',
              timestamp: new Date().toISOString(),
            });
            
            // ✅ Only register FCM if BOTH approved AND onboarded
            console.log('[LOGIN] Registering FCM token...');
            if (profileData.usn) {
              const fcmResult = await registerFcmToken(profileData.usn, "students", {
                collegeId: profileData.collegeId,
                semester: profileData.currentSemester,
                department: profileData.department
              });
              console.log('[LOGIN] FCM registration result:', fcmResult);
            }
            showToast("Login successful!", "success");
            setTimeout(() => { router.replace("/(student)/home"); setLoading(false); }, 500);
          }
        } catch (profileError) {
          console.error('[LOGIN] Profile fetch error:', {
            message: profileError.message,
            status: profileError.response?.status,
            data: profileError.response?.data,
          });
          const profileErrorMsg = getErrorMessage(profileError);
          console.warn('[LOGIN] Profile error to user:', profileErrorMsg);
          showToast(profileErrorMsg, "error");
          setLoading(false);
          return;
        }
      } else if (role === "hods") {
        try {
          showToast("Loading details...", "info");
          const hodData = data.hod;
          if (!hodData) throw new Error("Failed to load profile");

          const collegecode = hodData.collegeCode || hodData.collegecode;
          if (collegecode) {
            await AsyncStorage.setItem("collegecode", String(collegecode).toUpperCase());
          } else {
            throw new Error("College code not found. Please contact admin.");
          }

          await AsyncStorage.setItem("userName", hodData.name || email);
          await AsyncStorage.setItem("department", hodData.department || "");

          // ✅ Analytics: Log successful login for HOD
          await logEvent('login_success', {
            role: 'hod',
            department: hodData.department || 'unknown',
            college:hodData.collegeCode || 'unknown',
            timestamp: new Date().toISOString(),
          });

          // ✅ FCM registration only for students

          showToast("Login successful!", "success");
          setTimeout(() => { router.replace("/(Head_of_Department)/hod_profile"); setLoading(false); }, 500);
        } catch (hodError) {
          console.error('[LOGIN] HOD login error:', {
            message: hodError.message,
            status: hodError.response?.status,
            data: hodError.response?.data,
          });
          if (hodError.isTimeout || hodError.code === "TIMEOUT" || hodError.isNetworkError || hodError.code === "NETWORK_ERROR") {
            setGlobalError(mapErrorToStatus(hodError));
            setLoading(false);
            return;
          }
          const hodErrorMsg = getErrorMessage(hodError);
          console.warn('[LOGIN] HOD error to user:', hodErrorMsg);
          showToast(hodErrorMsg, "error");
          setLoading(false);
          return;
        }
      } else if (role === "placeofficers") {
        try {
          showToast("Loading officer details...", "info");
          const officerData = data.data || data.officer;
          if (!officerData) throw new Error("Failed to load officer profile");

          if (!officerData?.isEmailVerified) {
            showToast("Your email has not been verified by the admin.", "error");
            setLoading(false);
            return;
          }

          const collegecode = officerData.collegecode || officerData.collegeCode;
          if (collegecode) {
            await AsyncStorage.setItem("collegecode", String(collegecode).toUpperCase());
          } else {
            throw new Error("College code not found. Please contact admin.");
          }

          await AsyncStorage.setItem("userName", officerData.name || email);
          
          // ✅ Analytics: Log successful login for Placement Officer
          await logEvent('login_success', {
            role: 'placeofficer',
            college:officerData.collegecode || officerData.collegeCode || 'unknown',
            timestamp: new Date().toISOString(),
          });
          
          // ✅ FCM registration only for students

          // Persist college departments and collegeId locally (no UI needed)
          try {
            console.log('[LOGIN] Persisting officer data:', { 
              hasCollegeId: !!officerData.collegeId,
              collegeIdType: typeof officerData.collegeId,
              collegeIdValue: officerData.collegeId
            });
            
            const departments = (officerData.departments || []).map(d => String(d).trim().toUpperCase()).filter(Boolean);
            await AsyncStorage.setItem('college_departments', JSON.stringify(Array.from(new Set(departments))));
            if (officerData.collegeId) {
              const collegeIdStr = String(officerData.collegeId);
              await AsyncStorage.setItem('collegeId', collegeIdStr);
              console.log('[LOGIN] ✅ Saved collegeId:', collegeIdStr);
              
              // Verify it was saved
              const verify = await AsyncStorage.getItem('collegeId');
              console.log('[LOGIN] 🔍 Verified collegeId in storage:', verify);
            } else {
              console.warn('[LOGIN] ⚠️ officerData.collegeId is falsy!', officerData);
            }
          } catch (e) {
            console.warn('Failed to persist college data on login', e?.message || e);
          }

          showToast("Officer login successful!", "success");
          setTimeout(() => { router.replace("/(Placement_Officer)/PlaceOffice_home"); setLoading(false); }, 500);
        } catch (officerError) {
          console.error('[LOGIN] Officer login error:', {
            message: officerError.message,
            status: officerError.response?.status,
            data: officerError.response?.data,
          });
          if (officerError.isTimeout || officerError.code === "TIMEOUT" || officerError.isNetworkError || officerError.code === "NETWORK_ERROR") {
            setGlobalError(mapErrorToStatus(officerError));
            setLoading(false);
            return;
          }
          const officerErrorMsg = getErrorMessage(officerError);
          console.warn('[LOGIN] Officer error to user:', officerErrorMsg);
          showToast(officerErrorMsg, "error");
          setLoading(false);
          return;
        }
      }
    } catch (error) {
      // Extract and log error details clearly
      const errorMsg = error.message || 'Login failed';
      const errorStatus = error.response?.status || error.status || 'unknown';
      const errorData = error.response?.data || {};
      
      console.error('[LOGIN] Main login error:', {
        message: errorMsg,
        status: errorStatus,
        data: errorData,
        errorType: error.isTimeout ? 'TIMEOUT' : error.isNetworkError ? 'NETWORK' : 'REQUEST',
      });
      
      if (error.isTimeout || error.code === "TIMEOUT" || error.isNetworkError || error.code === "NETWORK_ERROR") {
        setGlobalError(mapErrorToStatus(error));
        setLoading(false);
        return;
      }
      
      // ✅ Get the extracted error message and show it
      const displayMessage = getErrorMessage(error);
      console.warn('[LOGIN] Displaying to user:', displayMessage);
      showToast(displayMessage, "error");
      setLoading(false);
    }
  };

  const selectedRole = roles.find((r) => r.value === role);
  const SelectedIcon = selectedRole?.icon || GraduationCap;

  const getToastColors = () => {
    switch (toastType) {
      case "success": return { bg: theme.card, border: "#10B981", icon: "✓" };
      case "error": return { bg: theme.card, border: "#EF4444", icon: "✕" };
      case "warning": return { bg: theme.card, border: "#F59E0B", icon: "!" };
      default: return { bg: theme.card, border: theme.accent || "#3B82F6", icon: "ℹ" };
    }
  };

  const toastColors = getToastColors();

  const dropdownMaxHeight = dropdownAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 220],
  });

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Toast */}
      {toastMessage !== "" && (
        <Animated.View
          style={{
            transform: [{ translateY: slideAnim }],
            position: "absolute",
            top: Platform.OS === "ios" ? 56 : 36,
            left: 20,
            right: 20,
            zIndex: 9999,
          }}
        >
          <View
            style={{
              alignSelf: "center",
              maxWidth: 380,
              width: "100%",
              borderRadius: 14,
              backgroundColor: toastColors.bg,
              borderWidth: 1,
              borderColor: `${toastColors.border}40`,
              borderLeftWidth: 4,
              borderLeftColor: toastColors.border,
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 14,
              paddingHorizontal: 16,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 8,
              gap: 12,
            }}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: `${toastColors.border}18`,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 16, color: toastColors.border, fontWeight: "700" }}>
                {toastColors.icon}
              </Text>
            </View>
            <Text
              style={{ fontSize: 14, fontWeight: "600", color: theme.text, flex: 1, lineHeight: 20 }}
              numberOfLines={2}
            >
              {toastMessage}
            </Text>
          </View>
        </Animated.View>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingVertical: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              paddingHorizontal: 24,
              opacity: fadeAnim,
              transform: [{ translateY: cardSlide }],
            }}
          >
            {/* ─── Logo & Branding ─── */}
            <Animated.View
              style={{
                alignItems: "center",
                marginBottom: 20,
                transform: [{ scale: logoScale }],
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  backgroundColor: `${theme.accent || theme.accent}15`,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                  borderWidth: 1.5,
                  borderColor: `${theme.accent || theme.accent}25`,
                }}
              >
              <Image 
  source={require("../icons/playstore.png")}
  style={{ width: 60, height: 60, resizeMode: "contain",borderRadius: 24 }}
/>
              </View>
              <Text
                style={{
                  fontSize: 22,
                  fontWeight: "800",
                  color: theme.text,
                  letterSpacing: -0.5,
                }}
              >
                Placely
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: theme.textLight,
                  marginTop: 4,
                  fontWeight: "500",
                }}
              >
                Your placement companion
              </Text>
            </Animated.View>

            {/* ─── Login Card ─── */}
            <View
              style={{
                width: "100%",
                maxWidth: 400,
                backgroundColor: theme.card,
                borderRadius: 20,
                padding: 20,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: isDark ? 0.3 : 0.08,
                shadowRadius: 24,
                elevation: 8,
                borderWidth: 1,
                borderColor: `${theme.border}40`,
              }}
            >
              {/* Header */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "700",
                    color: theme.text,
                    letterSpacing: -0.3,
                  }}
                >
                  Welcome back
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: theme.textLight,
                    marginTop: 6,
                    lineHeight: 20,
                  }}
                >
                  Sign in to continue to your dashboard
                </Text>
              </View>

              {/* ─── Email Input ─── */}
              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: theme.text,
                    marginBottom: 8,
                    letterSpacing: 0.2,
                  }}
                >
                  Email Address
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    borderWidth: 1.5,
                    borderColor: emailFocused
                      ? (theme.accent|| theme.accent)
                      : `${theme.border}80`,
                    borderRadius: 14,
                    backgroundColor: `${theme.background}80`,
                    paddingHorizontal: 14,
                    height: 46,
                    gap: 10,
                  }}
                >
                  <Mail
                    size={18}
                    color={emailFocused ? (theme.accent || theme.accent) : theme.textLight}
                  />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor={`${theme.textLight}80`}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    editable={!loading}
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                    style={{
                      flex: 1,
                      color: theme.text,
                      fontSize: 14,
                      paddingVertical: 0,
                    }}
                  />
                </View>
              </View>

              {/* ─── Password Input ─── */}
              <View style={{ marginBottom: 14 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: theme.text,
                      letterSpacing: 0.2,
                    }}
                  >
                    Password
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      showToast("Redirecting to password reset...", "info");
                      setTimeout(() => router.push("/Forgot_pass"), 500);
                    }}
                    disabled={loading}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: theme.accent || theme.accent,
                      }}
                    >
                      Forgot password?
                    </Text>
                  </TouchableOpacity>
                </View>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    borderWidth: 1.5,
                    borderColor: passwordFocused
                      ? (theme.accent|| theme.accent)
                      : `${theme.border}80`,
                    borderRadius: 14,
                    backgroundColor: `${theme.background}80`,
                    paddingHorizontal: 14,
                    height: 46,
                    gap: 10,
                  }}
                >
                  <Lock
                    size={18}
                    color={passwordFocused ? (theme.accent || theme.accent) : theme.textLight}
                  />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter your password"
                    placeholderTextColor={`${theme.textLight}80`}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    editable={!loading}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    style={{
                      flex: 1,
                      color: theme.text,
                      fontSize: 14,
                      paddingVertical: 0,
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={{ padding: 4 }}
                  >
                    {showPassword ? (
                      <EyeOff size={16} color={theme.textLight} />
                    ) : (
                      <Eye size={16} color={theme.textLight} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* ─── Role Selector ─── */}
              <View style={{ marginBottom: 14 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: theme.text,
                    marginBottom: 8,
                    letterSpacing: 0.2,
                  }}
                >
                  Sign in as
                </Text>

                <TouchableOpacity
                  onPress={() => !loading && setShowRoleDropdown(!showRoleDropdown)}
                  disabled={loading}
                  activeOpacity={0.7}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    borderWidth: 1.5,
                    borderColor: showRoleDropdown
                      ? (theme.accent || theme.accent)
                      : `${theme.border}80`,
                    borderRadius: 14,
                    backgroundColor: `${theme.background}80`,
                    paddingHorizontal: 14,
                    height: 52,
                    gap: 10,
                    opacity: loading ? 0.5 : 1,
                  }}
                >
                  <SelectedIcon
                    size={18}
                    color={showRoleDropdown ? (theme.accent || theme.accent) : theme.textLight}
                  />
                  <Text
                    style={{
                      flex: 1,
                      color: theme.text,
                      fontSize: 15,
                      fontWeight: "500",
                    }}
                  >
                    {selectedRole?.label}
                  </Text>
                  {showRoleDropdown ? (
                    <ChevronUp size={18} color={theme.accent || theme.accent} />
                  ) : (
                    <ChevronDown size={18} color={theme.textLight} />
                  )}
                </TouchableOpacity>

                {/* Animated Dropdown */}
                <Animated.View
                  style={{
                    maxHeight: dropdownMaxHeight,
                    overflow: "hidden",
                    marginTop: showRoleDropdown ? 8 : 0,
                  }}
                >
                  <View
                    style={{
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: `${theme.border}60`,
                      backgroundColor: theme.card,
                      overflow: "hidden",
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.1,
                      shadowRadius: 12,
                      elevation: 6,
                    }}
                  >
                    {roles.map((r, idx) => {
                      const RoleIcon = r.icon;
                      const isSelected = role === r.value;
                      const isLast = idx === roles.length - 1;
                      return (
                        <TouchableOpacity
                          key={r.value}
                          onPress={() => {
                            setRole(r.value);
                            setShowRoleDropdown(false);
                          }}
                          activeOpacity={0.6}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            paddingVertical: 10,
                            paddingHorizontal: 14,
                            backgroundColor: isSelected
                              ? `${theme.accent || theme.accent}10`
                              : "transparent",
                            borderBottomWidth: isLast ? 0 : 1,
                            borderBottomColor: `${theme.border}30`,
                            gap: 12,
                          }}
                        >
                          <View
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 10,
                              backgroundColor: isSelected
                                ? `${theme.accent || theme.accent}18`
                                : `${theme.border}25`,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <RoleIcon
                              size={15}
                              color={
                                isSelected
                                  ? (theme.accent || theme.accent)
                                  : theme.textLight
                              }
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                fontSize: 13,
                                fontWeight: isSelected ? "700" : "500",
                                color: isSelected ? (theme.accent || theme.accent) : theme.text,
                              }}
                            >
                              {r.label}
                            </Text>
                            <Text
                              style={{
                                fontSize: 10,
                                color: theme.textLight,
                                marginTop: 2,
                              }}
                            >
                              {r.sublabel}
                            </Text>
                          </View>
                          {isSelected && (
                            <View
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: 10,
                                backgroundColor: theme.accent || theme.accent,
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>✓</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </Animated.View>
              </View>

              {/* ─── Login Button ─── */}
              <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                <TouchableOpacity
                  onPress={handleLogin}
                  disabled={loading}
                  activeOpacity={0.8}
                  style={{
                    width: "100%",
                    height: 52,
                    borderRadius: 14,
                    backgroundColor: loading
                      ? `${theme.accent || theme.accent}60`
                      : (theme.black || theme.accent),
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "row",
                    gap: 8,
                    shadowColor: theme.accent || theme.accent,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: loading ? 0 : 0.3,
                    shadowRadius: 8,
                    elevation: loading ? 0 : 4,
                  }}
                >
                  {loading ? (
                    <>
                      <View
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: 9,
                          borderWidth: 2,
                          borderColor: "#ffffff50",
                          borderTopColor: "#fff",
                        }}
                      />
                      <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700" }}>
                        Signing in...
                      </Text>
                    </>
                  ) : (
                    <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700", letterSpacing: 0.3 }}>
                      Sign In
                    </Text>
                  )}
                </TouchableOpacity>
              </Animated.View>

              {/* ─── Register Link ─── */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "center",
                  alignItems: "center",
                  marginTop: 24,
                  gap: 4,
                }}
              >
                <Text style={{ fontSize: 14, color: theme.textLight }}>
                  Don't have an account?
                </Text>
                <TouchableOpacity
                  onPress={() => router.push("/Register")}
                  disabled={loading}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "700",
                      color: theme.accent || theme.accent,
                    }}
                  >
                    Register
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ─── Admin Login ─── */}
            <TouchableOpacity
              onPress={() => {
                showToast("Redirecting to admin login...", "info");
                setTimeout(() => router.push("/(Admin)/adminLogin"), 500);
              }}
              disabled={loading}
              activeOpacity={0.7}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                marginTop: 16,
                paddingVertical: 12,
                paddingHorizontal: 24,
                borderRadius: 12,
                backgroundColor: `${theme.card}`,
                borderWidth: 1,
                borderColor: `${theme.border}50`,
                gap: 8,
                opacity: loading ? 0.5 : 1,
              }}
            >
              <Shield size={16} color={theme.textLight} />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: theme.textLight,
                }}
              >
                Admin Login
              </Text>
            </TouchableOpacity>

            {/* ─── Legal Links ─── */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                marginTop: 32,
                flexWrap: "wrap",
                gap: 4,
              }}
            >
              <TouchableOpacity
                onPress={() => router.push("/(legal)/About")}
                disabled={loading}
                hitSlop={{ top: 6, bottom: 6 }}
              >
                <Text style={{ fontSize: 12, color: theme.textLight, fontWeight: "500" }}>
                  About
                </Text>
              </TouchableOpacity>

              <Text style={{ fontSize: 12, color: `${theme.textLight}50`, marginHorizontal: 6 }}>
                •
              </Text>

              <TouchableOpacity
                onPress={() => router.push("/(legal)/PrivacyPolicy")}
                disabled={loading}
                hitSlop={{ top: 6, bottom: 6 }}
              >
                <Text style={{ fontSize: 12, color: theme.textLight, fontWeight: "500" }}>
                  Privacy
                </Text>
              </TouchableOpacity>

              <Text style={{ fontSize: 12, color: `${theme.textLight}50`, marginHorizontal: 6 }}>
                •
              </Text>

              <TouchableOpacity
                onPress={() => router.push("/(legal)/TermsConditions")}
                disabled={loading}
                hitSlop={{ top: 6, bottom: 6 }}
              >
                <Text style={{ fontSize: 12, color: theme.textLight, fontWeight: "500" }}>
                  Terms
                </Text>
              </TouchableOpacity>
            </View>

            {/* Copyright */}
            <Text
              style={{
                fontSize: 11,
                color: `${theme.textLight}80`,
                textAlign: "center",
                marginTop: 16,
                marginBottom: 8,
              }}
            >
              © 2025 Placely. All rights reserved.
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}