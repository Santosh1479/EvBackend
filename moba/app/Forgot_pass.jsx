import React, { useState } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  StatusBar,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "../context/ThemeContext";
import { apiClient } from "../lib/api";
import "../global.css";

export default function ForgotPassword() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const [step, setStep] = useState(1);
  const [role, setRole] = useState("students");
  const [contactMethod, setContactMethod] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);

  const roles = [
    { value: "students", label: "Student" },
    { value: "hods", label: "Head of Department" },
    { value: "placeofficers", label: "Placement Officer" },
  ];

  const getApiRoute = (endpoint) => {
    const baseRoute = `/${role}`;
    if (endpoint === "forgot-password") return `${baseRoute}/forgot-password`;
    if (endpoint === "verify-otp") return `${baseRoute}/verify-otp`;
    if (endpoint === "reset-password") return `${baseRoute}/reset-password`;
  };

  React.useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((t) => t - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleSendOtp = async () => {
    if (!email) {
      Alert.alert("Validation Error", "Please enter your email");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert("Validation Error", "Please enter a valid email");
      return;
    }
    if (!role) {
      Alert.alert("Validation Error", "Please select your role");
      return;
    }

    setLoading(true);
    try {
      const apiRoute = getApiRoute("forgot-password");
      const payload = { channel: "email", email };
      const response = await apiClient.post(apiRoute, payload);

      if (response.status === 200) {
        Alert.alert(
          "Success",
          "OTP sent to your email. Check and enter the OTP.",
        );
        setStep(2);
        setTimer(300);
      } else {
        Alert.alert("Error", response.data?.message || "Failed to send OTP");
      }
    } catch (error) {
      if (error.response?.status === 404) {
        Alert.alert(
          "Not Found",
          "The email address you entered is not registered. Please check and try again.",
        );
      } else {
        Alert.alert(
          "Error",
          error.response?.data?.message ||
            "Failed to send OTP. Please try again.",
        );
      }
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) {
      Alert.alert("Validation Error", "Please enter the OTP");
      return;
    }
    if (otp.length !== 6) {
      Alert.alert("Validation Error", "OTP must be 6 digits");
      return;
    }

    setLoading(true);
    try {
      const apiRoute = getApiRoute("verify-otp");
      const payload = { channel: "email", identifier: email, otp };
      const response = await apiClient.post(apiRoute, payload);

      if (response.status === 200) {
        Alert.alert("Success", "OTP verified successfully");
        setStep(3);
      } else {
        Alert.alert("Error", response.data?.message || "Invalid OTP");
      }
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "OTP verification failed. Please try again.",
      );
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || !confirmPassword) {
      Alert.alert("Validation Error", "Please fill in all password fields");
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert("Validation Error", "Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Validation Error", "Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const apiRoute = getApiRoute("reset-password");
      const payload = { channel: "email", identifier: email, otp, newPassword };
      const response = await apiClient.post(apiRoute, payload);

      if (response.status === 200) {
        Alert.alert(
          "Success",
          "Password reset successfully. Please login with your new password.",
          [{ text: "OK", onPress: () => router.replace("/Login") }],
        );
      } else {
        Alert.alert(
          "Error",
          response.data?.message || "Failed to reset password",
        );
      }
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Failed to reset password. Please try again.",
      );
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = () => {
    setOtp("");
    handleSendOtp();
  };

  const selectedRoleLabel =
    roles.find((r) => r.value === role)?.label || "Select Role";

  const stepLabels = ["Account", "Verify", "Reset"];
  const stepIcons = ["👤", "🔐", "✅"];

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
      keyboardShouldPersistTaps="handled"
    >
      <StatusBar
        barStyle={
          theme.background === "#FFFFFF" ? "dark-content" : "light-content"
        }
      />

      <View className="flex-1 justify-center items-center px-5 py-10">
        {/* Header */}
        <View style={{ alignItems: "center", marginBottom: 28 }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              backgroundColor: theme.accent,
              justifyContent: "center",
              alignItems: "center",
              marginBottom: 16,
              shadowColor: theme.accent,
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.3,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            <Text style={{ fontSize: 28 }}>🔑</Text>
          </View>
          <Text
            style={{
              fontSize: 28,
              fontWeight: "800",
              color: theme.accent,
              letterSpacing: 0.5,
              marginBottom: 4,
            }}
          >
            Reset Password
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: theme.textLight,
              fontWeight: "400",
            }}
          >
            Recover your account access
          </Text>
        </View>

        {/* Step Indicator */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 28,
            width: "100%",
            maxWidth: 380,
            paddingHorizontal: 10,
          }}
        >
          {stepLabels.map((label, index) => {
            const stepNum = index + 1;
            const isActive = step === stepNum;
            const isCompleted = step > stepNum;

            return (
              <React.Fragment key={index}>
                <View style={{ alignItems: "center", flex: 1 }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: isActive
                        ? isDark
                          ? theme.black
                          : theme.accent
                        : isCompleted
                          ? isDark
                            ? theme.black + "30"
                            : theme.accent + "30"
                          : theme.border + "60",
                      justifyContent: "center",
                      alignItems: "center",
                      marginBottom: 6,
                      shadowColor: isActive ? theme.accent : "transparent",
                      shadowOffset: { width: 0, height: 3 },
                      shadowOpacity: isActive ? 0.4 : 0,
                      shadowRadius: 6,
                      elevation: isActive ? 4 : 0,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: isCompleted ? 16 : 14,
                        fontWeight: "700",
                        color: isActive
                          ? "#FFFFFF"
                          : isCompleted
                            ? theme.accent
                            : theme.textLight,
                      }}
                    >
                      {isCompleted ? "✓" : stepNum}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: isActive ? "700" : "500",
                      color: isActive ? theme.accent : theme.textLight,
                      letterSpacing: 0.3,
                    }}
                  >
                    {label}
                  </Text>
                </View>
                {index < stepLabels.length - 1 && (
                  <View
                    style={{
                      flex: 0.6,
                      height: 2,
                      borderRadius: 1,
                      backgroundColor: isCompleted
                        ? theme.accent + "50"
                        : theme.border + "40",
                      marginBottom: 20,
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
        </View>

        {/* Main Card */}
        <View
          style={{
            width: "100%",
            maxWidth: 380,
            backgroundColor: theme.card,
            borderRadius: 20,
            padding: 24,
            shadowColor: theme.shadow,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.12,
            shadowRadius: 24,
            elevation: 6,
            borderWidth: 1,
            borderColor: theme.border
              ? theme.border + "30"
              : "rgba(0,0,0,0.05)",
          }}
        >
          {/* Step 1: Role & Email */}
          {step === 1 && (
            <>
              {/* Role Dropdown */}
              <View style={{ marginBottom: 18 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: theme.text,
                    marginBottom: 8,
                    letterSpacing: 0.3,
                    textTransform: "uppercase",
                  }}
                >
                  Account Type
                </Text>

                <TouchableOpacity
                  onPress={() =>
                    !loading && setShowRoleDropdown(!showRoleDropdown)
                  }
                  disabled={loading}
                  style={{
                    width: "100%",
                    borderRadius: 12,
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    borderWidth: 1.5,
                    borderColor: showRoleDropdown ? theme.accent : theme.border,
                    backgroundColor: theme.background,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    opacity: loading ? 0.5 : 1,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        backgroundColor: theme.accent + "15",
                        justifyContent: "center",
                        alignItems: "center",
                        marginRight: 12,
                      }}
                    >
                      <Text style={{ fontSize: 14 }}>👤</Text>
                    </View>
                    <Text
                      style={{
                        color: theme.text,
                        fontSize: 15,
                        fontWeight: "500",
                      }}
                    >
                      {selectedRoleLabel}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: theme.accent,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {showRoleDropdown ? "▲" : "▼"}
                  </Text>
                </TouchableOpacity>

                {showRoleDropdown && !loading && (
                  <View
                    style={{
                      width: "100%",
                      borderRadius: 12,
                      marginTop: 8,
                      borderWidth: 1,
                      borderColor: theme.border,
                      backgroundColor: theme.card,
                      overflow: "hidden",
                      shadowColor: theme.shadow,
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.15,
                      shadowRadius: 8,
                      elevation: 5,
                    }}
                  >
                    {roles.map((r, index) => (
                      <TouchableOpacity
                        key={r.value}
                        onPress={() => {
                          setRole(r.value);
                          setShowRoleDropdown(false);
                          setEmail("");
                          setOtp("");
                          setContactMethod("email");
                          setTimer(0);
                        }}
                        style={{
                          paddingVertical: 14,
                          paddingHorizontal: 16,
                          backgroundColor:
                            role === r.value ? theme.accent + "12" : theme.card,
                          borderBottomWidth: index < roles.length - 1 ? 1 : 0,
                          borderBottomColor: theme.border + "40",
                          flexDirection: "row",
                          alignItems: "center",
                        }}
                      >
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor:
                              role === r.value ? theme.accent : "transparent",
                            marginRight: 12,
                          }}
                        />
                        <Text
                          style={{
                            color: role === r.value ? theme.accent : theme.text,
                            fontWeight: role === r.value ? "700" : "400",
                            fontSize: 14,
                          }}
                        >
                          {r.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Email Input */}
              <View style={{ marginBottom: 24 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: theme.text,
                    marginBottom: 8,
                    letterSpacing: 0.3,
                    textTransform: "uppercase",
                  }}
                >
                  Email Address
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: theme.border,
                    backgroundColor: theme.background,
                    paddingHorizontal: 14,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: theme.accent + "15",
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: 10,
                    }}
                  >
                    <Text style={{ fontSize: 14 }}>📧</Text>
                  </View>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Enter your registered email"
                    placeholderTextColor={theme.textLight}
                    keyboardType="email-address"
                    editable={!loading}
                    autoCapitalize="none"
                    style={{
                      flex: 1,
                      paddingVertical: 14,
                      color: theme.text,
                      fontSize: 15,
                    }}
                  />
                </View>
              </View>

              {/* Send OTP Button */}
              <TouchableOpacity
                onPress={handleSendOtp}
                disabled={loading}
                style={{
                  width: "100%",
                  paddingVertical: 16,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: isDark ? theme.black : theme.accent,
                  opacity: loading ? 0.7 : 1,
                  marginBottom: 12,
                  shadowColor: theme.accent,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: loading ? 0 : 0.3,
                  shadowRadius: 8,
                  elevation: loading ? 0 : 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#FFFFFF",
                    letterSpacing: 0.5,
                  }}
                >
                  {loading ? "Sending OTP..." : "Send OTP"}
                </Text>
              </TouchableOpacity>

              {/* Back Button */}
              <TouchableOpacity
                onPress={() => router.back()}
                disabled={loading}
                style={{
                  width: "100%",
                  paddingVertical: 14,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "transparent",
                  borderWidth: 1.5,
                  borderColor: theme.border,
                  opacity: loading ? 0.7 : 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: theme.text,
                  }}
                >
                  Back to Login
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* Step 2: OTP Verification */}
          {step === 2 && (
            <>
              <View style={{ alignItems: "center", marginBottom: 20 }}>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    backgroundColor: theme.accent + "15",
                    justifyContent: "center",
                    alignItems: "center",
                    marginBottom: 14,
                  }}
                >
                  <Text style={{ fontSize: 26 }}>📨</Text>
                </View>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: theme.text,
                    marginBottom: 4,
                  }}
                >
                  Check Your Email
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: theme.textLight,
                    textAlign: "center",
                    lineHeight: 20,
                  }}
                >
                  We've sent a 6-digit verification code to{"\n"}
                  <Text style={{ fontWeight: "600", color: theme.accent }}>
                    {email}
                  </Text>
                </Text>
              </View>

              {/* OTP Input */}
              <View style={{ marginBottom: 8 }}>
                <TextInput
                  value={otp}
                  onChangeText={setOtp}
                  placeholder="000000"
                  placeholderTextColor={theme.textLight + "60"}
                  keyboardType="numeric"
                  maxLength={6}
                  editable={!loading}
                  style={{
                    width: "100%",
                    borderRadius: 14,
                    paddingVertical: 18,
                    paddingHorizontal: 16,
                    borderWidth: 1.5,
                    borderColor: otp.length === 6 ? theme.accent : theme.border,
                    backgroundColor: theme.background,
                    color: theme.text,
                    fontSize: 28,
                    fontWeight: "700",
                    textAlign: "center",
                    letterSpacing: 12,
                  }}
                />
              </View>

              {/* Timer / Resend */}
              <View style={{ alignItems: "center", marginBottom: 24 }}>
                {timer > 0 ? (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginTop: 10,
                      paddingHorizontal: 14,
                      paddingVertical: 6,
                      borderRadius: 20,
                      backgroundColor: theme.accent + "10",
                    }}
                  >
                    <Text style={{ fontSize: 12, marginRight: 4 }}>⏱️</Text>
                    <Text
                      style={{
                        color: theme.accent,
                        fontSize: 13,
                        fontWeight: "600",
                      }}
                    >
                      Resend in {Math.floor(timer / 60)}:
                      {(timer % 60).toString().padStart(2, "0")}
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={handleResendOtp}
                    disabled={loading}
                    style={{
                      marginTop: 10,
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: theme.accent + "12",
                    }}
                  >
                    <Text
                      style={{
                        color: theme.accent,
                        fontSize: 13,
                        fontWeight: "700",
                      }}
                    >
                      🔄 Resend OTP
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Verify Button */}
              <TouchableOpacity
                onPress={handleVerifyOtp}
                disabled={loading}
                style={{
                  width: "100%",
                  paddingVertical: 16,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: loading ? theme.textLight : theme.accent,
                  opacity: loading ? 0.7 : 1,
                  marginBottom: 12,
                  shadowColor: theme.accent,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: loading ? 0 : 0.3,
                  shadowRadius: 8,
                  elevation: loading ? 0 : 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#FFFFFF",
                    letterSpacing: 0.5,
                  }}
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                </Text>
              </TouchableOpacity>

              {/* Back Button */}
              <TouchableOpacity
                onPress={() => {
                  setStep(1);
                  setOtp("");
                }}
                disabled={loading}
                style={{
                  width: "100%",
                  paddingVertical: 14,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "transparent",
                  borderWidth: 1.5,
                  borderColor: theme.border,
                  opacity: loading ? 0.7 : 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: theme.text,
                  }}
                >
                  Back
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* Step 3: New Password */}
          {step === 3 && (
            <>
              <View style={{ alignItems: "center", marginBottom: 20 }}>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    backgroundColor: theme.accent + "15",
                    justifyContent: "center",
                    alignItems: "center",
                    marginBottom: 14,
                  }}
                >
                  <Text style={{ fontSize: 26 }}>🛡️</Text>
                </View>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: theme.text,
                    marginBottom: 4,
                  }}
                >
                  Create New Password
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: theme.textLight,
                    textAlign: "center",
                    lineHeight: 20,
                  }}
                >
                  Choose a strong password for your account
                </Text>
              </View>

              {/* New Password */}
              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: theme.text,
                    marginBottom: 8,
                    letterSpacing: 0.3,
                    textTransform: "uppercase",
                  }}
                >
                  New Password
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: theme.border,
                    backgroundColor: theme.background,
                    paddingHorizontal: 14,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: theme.accent + "15",
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: 10,
                    }}
                  >
                    <Text style={{ fontSize: 14 }}>🔒</Text>
                  </View>
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="Enter new password"
                    placeholderTextColor={theme.textLight}
                    secureTextEntry
                    editable={!loading}
                    style={{
                      flex: 1,
                      paddingVertical: 14,
                      color: theme.text,
                      fontSize: 15,
                    }}
                  />
                </View>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginTop: 6,
                    paddingLeft: 4,
                  }}
                >
                  <Text style={{ fontSize: 10, marginRight: 4 }}>ℹ️</Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: theme.textLight,
                      fontWeight: "400",
                    }}
                  >
                    Minimum 6 characters
                  </Text>
                </View>
              </View>

              {/* Confirm Password */}
              <View style={{ marginBottom: 24 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: theme.text,
                    marginBottom: 8,
                    letterSpacing: 0.3,
                    textTransform: "uppercase",
                  }}
                >
                  Confirm Password
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor:
                      confirmPassword && confirmPassword === newPassword
                        ? theme.accent
                        : theme.border,
                    backgroundColor: theme.background,
                    paddingHorizontal: 14,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: theme.accent + "15",
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: 10,
                    }}
                  >
                    <Text style={{ fontSize: 14 }}>🔒</Text>
                  </View>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm new password"
                    placeholderTextColor={theme.textLight}
                    secureTextEntry
                    editable={!loading}
                    style={{
                      flex: 1,
                      paddingVertical: 14,
                      color: theme.text,
                      fontSize: 15,
                    }}
                  />
                  {confirmPassword && confirmPassword === newPassword && (
                    <Text style={{ fontSize: 16 }}>✅</Text>
                  )}
                </View>
              </View>

              {/* Reset Button */}
              <TouchableOpacity
                onPress={handleResetPassword}
                disabled={loading}
                style={{
                  width: "100%",
                  paddingVertical: 16,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: loading ? theme.textLight : theme.accent,
                  opacity: loading ? 0.7 : 1,
                  marginBottom: 12,
                  shadowColor: theme.accent,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: loading ? 0 : 0.3,
                  shadowRadius: 8,
                  elevation: loading ? 0 : 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#FFFFFF",
                    letterSpacing: 0.5,
                  }}
                >
                  {loading ? "Resetting..." : "Reset Password"}
                </Text>
              </TouchableOpacity>

              {/* Back Button */}
              <TouchableOpacity
                onPress={() => setStep(2)}
                disabled={loading}
                style={{
                  width: "100%",
                  paddingVertical: 14,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "transparent",
                  borderWidth: 1.5,
                  borderColor: theme.border,
                  opacity: loading ? 0.7 : 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: theme.text,
                  }}
                >
                  Back
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Security Note */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginTop: 24,
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: theme.accent + "08",
          }}
        >
          <Text style={{ fontSize: 13, marginRight: 8 }}>🔐</Text>
          <Text
            style={{
              fontSize: 12,
              color: theme.textLight,
              fontWeight: "500",
              flex: 1,
              lineHeight: 18,
            }}
          >
            Your information is secure and encrypted
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
