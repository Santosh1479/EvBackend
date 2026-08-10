import React, { useState, useRef, useEffect ,useCallback} from "react";
import {
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Modal,
  Dimensions,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import StorageManager from "../utils/StorageManager";
import { useTheme } from "../context/ThemeContext";
import { registerUser } from "../lib/api";
import { apiClient } from "../lib/api";
import * as Notifications from "expo-notifications";
import { termsAndConditions } from "../constants/termsContent";
import "../global.css";
import {
  Eye, EyeOff, ChevronDown, ChevronUp, Mail, Lock, Phone, User,
  GraduationCap, UserCircle, Briefcase, BookOpen, Code, Hash,
  Building2, Shield, FileText, X, Check, HelpCircle, ArrowLeft,
} from "lucide-react-native";

import {
  getErrorMessage,
  mapErrorToStatus,
} from "../utils/showToast";
import { useGlobalError } from "./_layout";
import engineeringSkills from "../data/engineeringSkills.json";

export default function Register() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { setGlobalError } = useGlobalError();

  const [role, setRole] = useState("Student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [usn, setUsn] = useState("");
  const [department, setDepartment] = useState("");
  const [collegeNameFromUSN, setCollegeNameFromUSN] = useState("");
  const [lookingUpUSN, setLookingUpUSN] = useState(false);
  const [usnLookupError, setUsnLookupError] = useState("");
  const [lastLookedUpUSN, setLastLookedUpUSN] = useState("");  // Track last successful lookup
  
  // ✅ College code lookup (for HODs/POs)
  const [lookingUpCollege, setLookingUpCollege] = useState(false);
  const [collegeLookupError, setCollegeLookupError] = useState("");
  const [lastLookedUpCollege, setLastLookedUpCollege] = useState("");
  const [departmentList, setDepartmentList] = useState([]); // List of {code, name}
  const [selectedDepartmentName, setSelectedDepartmentName] = useState(""); // Display name
  
  // const [skills, setSkills] = useState("");
  const [loading, setLoading] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [collegeCode, setCollegeCode] = useState("");
  const [showCollegeCodeHint, setShowCollegeCodeHint] = useState(false);
  const [showPassword, setShowPassword] = useState(false);


const [skills, setSkills] = useState(""); // Changed from "" to []
const [skillsDropdownOpen, setSkillsDropdownOpen] = useState(false);
const [skillSearchQuery, setSkillSearchQuery] = useState("");

  // Focus states
  const [focusedField, setFocusedField] = useState(null);

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("info");
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const cardSlide = useRef(new Animated.Value(20)).current;
  const dropdownAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  const roles = [
    { value: "students", label: "Student", icon: GraduationCap, sublabel: "Join placement drives" },
    { value: "hods", label: "Head of Department", icon: UserCircle, sublabel: "Manage dept. placements" },
    { value: "placeofficers", label: "Placement Officer", icon: Briefcase, sublabel: "Oversee all drives" },
  ];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(cardSlide, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    Animated.timing(dropdownAnim, {
      toValue: showRoleDropdown ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [showRoleDropdown]);

  // ✅ Helper: Get button color that works on dark backgrounds
  const getButtonBgColor = () => {
    if (theme.accent === "#FFFFFF" || theme.accent === theme.text) {
      return theme.border || "#333333";
    }
    return theme.accent;
  };

  const getButtonTextColor = () => {
    if (theme.accent === "#FFFFFF" || theme.accent === theme.text) {
      return theme.text;
    }
    return "#fff";
  };

  // ✅ NEW: Reset lookup button when USN changes from last looked up value
  useEffect(() => {
    if (usn.trim() !== lastLookedUpUSN && lookingUpUSN) {
      setLookingUpUSN(false); // Enable button if USN changed during loading
    }
  }, [usn, lastLookedUpUSN]);

  const showToast = (message, type = "info") => {
    setToastMessage(message);
    setToastType(type);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
    setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setToastMessage(""));
    }, 3000);
  };

  // ✅ NEW: Look up college and departments by USN
  const lookupCollegeByUSN = async () => {
    if (!usn || usn.trim().length < 10) {
      setUsnLookupError("USN must be at least 10 characters");
      return;
    }

    setLookingUpUSN(true);
    setUsnLookupError("");
    showToast("Looking up college and department...", "info");

    try {
      const response = await apiClient.post("/students/lookup-by-usn", { usn: usn.trim() });
      
      if (response?.data?.success) {
        const { collegeName: name, departmentName: dept, departmentCode } = response.data.data;
        setCollegeNameFromUSN(name);
        setDepartment(dept?.toUpperCase() || ""); // ✅ Capitalize department
        setUsnLookupError("");
        setLastLookedUpUSN(usn.trim()); // ✅ Save trimmed USN
        showToast(`✓ ${name} - ${dept?.toUpperCase()}`, "success");
      } else {
        const errorMsg = response?.data?.message || "Failed to lookup college";
        setUsnLookupError(errorMsg);
        showToast(errorMsg, "error");
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || getErrorMessage(error) || "Failed to lookup college";
      setUsnLookupError(errorMsg);
      showToast(errorMsg, "error");
      console.error("College lookup error:", error);
    } finally {
      setLookingUpUSN(false);
    }
  };

  // ✅ NEW: Look up college by code and get departments (for HODs/POs)
  const lookupCollegeByCode = async () => {
    if (!collegeCode || collegeCode.length === 0) {
      setCollegeLookupError("College code is required");
      return;
    }

    setLookingUpCollege(true);
    setCollegeLookupError("");
    showToast("Looking up college and departments...", "info");

    try {
      const response = await apiClient.post("/students/lookup-by-college-code", { collegeCode });
      
      if (response?.data?.success) {
        const { collegeName: name, departments } = response.data.data;
        setDepartmentList(departments); // Array of {code, name}
        setCollegeLookupError("");
        setLastLookedUpCollege(collegeCode);
        setSelectedDepartmentName(""); // Reset selection
        showToast(`✓ ${name} - ${departments.length} departments found`, "success");
      } else {
        const errorMsg = response?.data?.message || "Failed to lookup college";
        setCollegeLookupError(errorMsg);
        showToast(errorMsg, "error");
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || getErrorMessage(error) || "Failed to lookup college";
      setCollegeLookupError(errorMsg);
      showToast(errorMsg, "error");
      console.error("College code lookup error:", error);
    } finally {
      setLookingUpCollege(false);
    }
  };

  const animateButtonPress = () => {
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
  };

const getAllSkillsWithCategory = () => {
  const allSkills = [];
  
  // Add common skills
  // engineeringSkills.commonSkills.forEach(skill => {
  //   allSkills.push({ name: skill, category: "Common Skills" });
  // });
  
  // Add ALL department skills (not just selected department)
  const departments = [
    "computerScience_IT",
    "electronics_communication",
    "electrical_engineering",
    "mechanical_engineering",
    "civil_engineering",
    "aerospace_engineering",
    "chemical_engineering",
    "biotechnology_engineering",
    "industrial_production_engineering",
    "emerging_interdisciplinary"
  ];
  
  departments.forEach(deptKey => {
    if (engineeringSkills[deptKey]) {
      const deptSkills = engineeringSkills[deptKey];
      
      // Handle nested objects (like computerScience_IT with subcategories)
      if (typeof deptSkills === 'object' && !Array.isArray(deptSkills)) {
        Object.entries(deptSkills).forEach(([subcategory, skillsList]) => {
          if (Array.isArray(skillsList)) {
            skillsList.forEach(skill => {
              allSkills.push({ name: skill, category: subcategory });
            });
          }
        });
      } else if (Array.isArray(deptSkills)) {
        // Handle simple arrays (like electronics_communication)
        deptSkills.forEach(skill => {
          allSkills.push({ name: skill, category: deptKey.replace(/_/g, " ") });
        });
      }
    }
  });
  
  return allSkills;
};

const getFilteredSkills = () => {
  return getAllSkillsWithCategory().filter(
    skill => 
      !skills.includes(skill.name) &&
      skill.name.toLowerCase().includes(skillSearchQuery.toLowerCase())
  );
};

const addSkill = (skillName) => {
  setSkills([...skills, skillName]);
  setSkillSearchQuery("");
};

const removeSkill = (skillToRemove) => {
  setSkills(skills.filter(s => s !== skillToRemove));
};
  const handleRegister = async () => {
    if (!name || !email || !phone || !password) {
      showToast("Please fill in all required fields", "error");
      return;
    }
    if (role === "students" && (!usn || !department)) {
      showToast("Please enter USN and select Department", "error");
      return;
    }
    if ((role === "hods" || role === "placeofficers") && !collegeCode.trim()) {
      showToast("Please enter your college code", "error");
      return;
    }
    if (!termsAccepted) {
      showToast("You must accept Terms & Conditions to register", "error");
      return;
    }

    animateButtonPress();
    setLoading(true);

    try {
      showToast("Registering...", "info");
      const additionalData = {
        phone: phone.trim(),
        ...(role === "students" && {
          usn: usn.trim(),
          // department,
          skills: Array.isArray(skills) ? skills.map(s => s.trim()).filter(s => s) : skills.split(",").map((s) => s.trim()).filter((s) => s),
        }),
        ...(role === "hods" && {
          department: department.trim(),
          collegecode: collegeCode.trim().toUpperCase(),
        }),
        ...(role === "placeofficers" && {
          collegecode: collegeCode.trim().toUpperCase(),
        }),
      };

      const data = await registerUser(name.trim(), email.trim(), password.trim(), role, additionalData);

      if (data?.success && data?.accessToken) {
        // ✅ Clear old cache from previous account
        await AsyncStorage.removeItem("cachedStudentProfile");
        await AsyncStorage.removeItem("cachedStudentDrives");
        await AsyncStorage.removeItem("cachedDashboardData");
        await AsyncStorage.removeItem("lastDashboardApiCall");
        
        await AsyncStorage.setItem("role", role);
        await AsyncStorage.setItem("termsAccepted", "true");
        await AsyncStorage.setItem("userEmail", email);
        await AsyncStorage.setItem("userPhone", phone);
        await AsyncStorage.setItem("userName", data.hod?.name || data.officer?.name || name);
        await AsyncStorage.setItem("userDepartment", department);
        
        // ✅ Store USN for students
        if (role === "students" && usn) {
          await AsyncStorage.setItem("userUSN", usn);
        }
        
        // ✅ Store approval status from registration response
        if (data?.student?.approval) {
          await AsyncStorage.setItem("approval", data.student.approval);
        } else if (data?.hod?.approval) {
          await AsyncStorage.setItem("approval", data.hod.approval);
        } else if (data?.officer?.approval) {
          await AsyncStorage.setItem("approval", data.officer.approval);
        }

        if (role === "hods" || role === "placeofficers") {
          await AsyncStorage.setItem("collegecode", collegeCode.trim().toUpperCase());
        }

          // Persist college departments for Placement Officers
          if (role === 'placeofficers') {
            try {
              const departments = (data?.officer?.departments || []).map(d => String(d).trim().toUpperCase()).filter(Boolean);
              await AsyncStorage.setItem('college_departments', JSON.stringify(Array.from(new Set(departments))));
              if (data?.officer?.collegeId) {
                await AsyncStorage.setItem('collegeId', String(data.officer.collegeId));
              }
            } catch (e) {
              console.warn('Failed to store college departments locally', e?.message || e);
            }
          }

        showToast("Registration successful!", "success");
        // Register Expo push token with backend (Expo-managed flow)
        // ✅ Skip FCM if account is not yet approved OR not onboarded
        if ((data?.student?.approval === 'approved' && data?.student?.onboarded) || 
            (data?.hod?.approval === 'approved' && data?.hod?.onboarded) || 
            (data?.officer?.approval === 'approved' && data?.officer?.onboarded)) {
          (async () => {
            try {
              // request permission and get token
              const { status } = await Notifications.requestPermissionsAsync();
              if (status === 'granted') {
                const { data: expoToken } = await Notifications.getDevicePushTokenAsync();
                if (expoToken) {
                  // determine metadata
                  const collegeId = data?.student?.collegeId || data?.hod?.collegeId || data?.officer?.collegeId || null;
                  const semester = data?.student?.currentSemester || null;
                  const deptMetadata = role === 'students' ? data?.student?.department : null;
                  const endpoint = role === 'students' ? '/students/fcm-token' : role === 'hods' ? '/hods/fcm-token' : '/placeofficers/fcm-token';
                  await apiClient.post(endpoint, { fcmToken: expoToken, collegeId, semester, department: deptMetadata });
                  await AsyncStorage.setItem('fcm_token', expoToken);
                  console.log('[FCM] Expo token registered after registration');
                }
              }
            } catch (e) {
              console.warn('[FCM] register after register failed', e?.message || e);
            }
          })();
        } else {
          console.log('[FCM] ⏸ Skipped (account pending approval)');
        }
        setTimeout(() => {
          if (role === "students") router.replace("/(student)/Onboarding");
          else if (role === "hods") router.replace("/(Head_of_Department)/hod_profile");
          else if (role === "placeofficers") router.replace("/(Placement_Officer)/PlaceOffice_home");
          setLoading(false);
        }, 500);
      } else {
        showToast(data?.message || "Registration failed", "error");
        setLoading(false);
      }
    } catch (error) {
      if (error.isTimeout || error.code === "TIMEOUT" || error.isNetworkError || error.code === "NETWORK_ERROR") {
        setGlobalError(mapErrorToStatus(error));
        setLoading(false);
        return;
      }
      const errorMsg = getErrorMessage(error);
      if (errorMsg.includes("not registered") || errorMsg.includes("Unauthorized")) {
        showToast(`Your email is not registered for college ${collegeCode}. Please contact the admin.`, "error");
        setCollegeCode("");
      } else if (errorMsg.includes("already exists") || errorMsg.includes("duplicate") || error.response?.status === 409) {
        showToast("An account with this email already exists.", "error");
        setEmail("");
      } else if (errorMsg.includes("not found") || error.response?.status === 404) {
        showToast(`College with code "${collegeCode}" not found.`, "error");
        setCollegeCode("");
      } else {
        showToast(errorMsg, "error");
      }
      setLoading(false);
    }
  };

  const selectedRole = roles.find((r) => r.value === role);
  const SelectedIcon = selectedRole?.icon || GraduationCap;
  const selectedRoleLabel = selectedRole?.label || "Select your role";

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

  // Reusable input field component
  const InputField = useCallback(({ icon: Icon, label, value, onChangeText, placeholder, keyboardType, secureTextEntry, autoCapitalize, fieldKey, rightElement }) => {
    const isFocused = focusedField === fieldKey;
    return (
      <View style={{ marginBottom: 14 }}>
        <Text style={{ fontSize: 12, fontWeight: "600", color: theme.text, marginBottom: 6, letterSpacing: 0.2 }}>
          {label}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            borderWidth: 1.5,
            borderColor: isFocused ? (theme.accent || theme.accent) : `${theme.border}80`,
            borderRadius: 12,
            backgroundColor: `${theme.background}80`,
            paddingHorizontal: 12,
            height: 46,
            gap: 8,
          }}
        >
          <Icon size={16} color={isFocused ? (theme.accent || theme.accent) : theme.textLight} />
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={`${theme.textLight}80`}
            keyboardType={keyboardType}
            secureTextEntry={secureTextEntry}
            autoCapitalize={autoCapitalize || "none"}
            editable={!loading}
            onFocus={() => setFocusedField(fieldKey)}
            onBlur={() => setFocusedField(null)}
            style={{ flex: 1, color: theme.text, fontSize: 14, paddingVertical: 0 }}
          />
          {rightElement}
        </View>
      </View>
    );
  },[focusedField, theme, loading]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Toast */}
      {toastMessage !== "" && (
        <Animated.View
          style={{
            transform: [{ translateY: slideAnim }],
            position: "absolute",
            top: Platform.OS === "ios" ? 56 : 36,
            left: 20, right: 20,
            zIndex: 9999,
          }}
        >
          <View
            style={{
              alignSelf: "center",
              maxWidth: 380,
              width: "100%",
              borderRadius: 12,
              backgroundColor: toastColors.bg,
              borderWidth: 1,
              borderColor: `${toastColors.border}40`,
              borderLeftWidth: 4,
              borderLeftColor: toastColors.border,
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 12,
              paddingHorizontal: 14,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 8,
              gap: 10,
            }}
          >
            <View
              style={{
                width: 28, height: 28, borderRadius: 14,
                backgroundColor: `${toastColors.border}18`,
                alignItems: "center", justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 14, color: toastColors.border, fontWeight: "700" }}>
                {toastColors.icon}
              </Text>
            </View>
            <Text
              style={{ fontSize: 13, fontWeight: "600", color: theme.text, flex: 1, lineHeight: 18 }}
              numberOfLines={2}
            >
              {toastMessage}
            </Text>
          </View>
        </Animated.View>
      )}

      {/* Terms Modal */}
      <Modal visible={showTermsModal} animationType="slide" transparent={false} onRequestClose={() => setShowTermsModal(false)}>
        <View style={{ flex: 1, backgroundColor: theme.background }}>
          <View
            style={{
              flexDirection: "row", justifyContent: "space-between", alignItems: "center",
              paddingHorizontal: 20, paddingVertical: 14,
              borderBottomWidth: 1, borderBottomColor: `${theme.border}40`,
              backgroundColor: theme.card,
              paddingTop: Platform.OS === "ios" ? 56 : 38,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 36, height: 36, borderRadius: 10,
                  backgroundColor: `${theme.accent || theme.accent}15`,
                  alignItems: "center", justifyContent: "center",
                }}
              >
                <FileText size={18} color={theme.accent || theme.accent} />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "700", color: theme.text }}>
                Terms & Conditions
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowTermsModal(false)}
              style={{
                width: 32, height: 32, borderRadius: 16,
                backgroundColor: `${theme.border}30`,
                alignItems: "center", justifyContent: "center",
              }}
            >
              <X size={16} color={theme.textLight} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16 }}
            showsVerticalScrollIndicator={true}
          >
            <Text style={{ fontSize: 12, color: theme.text, lineHeight: 20, marginBottom: 20, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" }}>
              {termsAndConditions}
            </Text>
          </ScrollView>

          <View
            style={{
              paddingHorizontal: 20, paddingBottom: Platform.OS === "ios" ? 38 : 52, paddingTop: 12,
              borderTopWidth: 1, borderTopColor: `${theme.border}40`,
              backgroundColor: theme.card,
              flexDirection: "row", gap: 12,
            }}
          >
            <TouchableOpacity
              onPress={() => { setTermsAccepted(true); setShowTermsModal(false); }}
              style={{
                flex: 1.5, flexDirection: "row", alignItems: "center", justifyContent: "center",
                backgroundColor: theme.accent || theme.accent,
                paddingVertical: 14, borderRadius: 12, gap: 8,
              }}
            >
              <Check size={16} color="#fff" />
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>I Agree</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowTermsModal(false)}
              style={{
                flex: 1, alignItems: "center", justifyContent: "center",
                backgroundColor: `${theme.border}30`,
                paddingVertical: 14, borderRadius: 12,
                borderWidth: 1, borderColor: `${theme.border}50`,
              }}
            >
              <Text style={{ color: theme.textLight, fontWeight: "600", fontSize: 14 }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* College Code Hint Modal */}
      <Modal visible={showCollegeCodeHint} transparent animationType="fade" onRequestClose={() => setShowCollegeCodeHint(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", paddingHorizontal: 24 }}>
          <View
            style={{
              backgroundColor: theme.card, borderRadius: 20, overflow: "hidden",
              width: "100%", maxWidth: 340,
              shadowColor: "#000", shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.2, shadowRadius: 20, elevation: 12,
            }}
          >
            <View style={{ padding: 24, alignItems: "center" }}>
              <View
                style={{
                  width: 52, height: 52, borderRadius: 26,
                  backgroundColor: `${theme.accent || theme.accent}15`,
                  alignItems: "center", justifyContent: "center", marginBottom: 16,
                }}
              >
                <HelpCircle size={24} color={theme.accent || theme.accent} />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "700", color: theme.text, textAlign: "center", marginBottom: 10 }}>
                College Code Format
              </Text>
              <Text style={{ fontSize: 13, color: theme.textLight, textAlign: "center", lineHeight: 20 }}>
                Enter the college code as{" "}
                <Text style={{ fontWeight: "700", color: theme.accent || theme.accent }}>AB</Text>
                {" "}if your USNs are like{" "}
                <Text style={{ fontWeight: "700", color: theme.accent || theme.accent }}>1AB11CS111</Text>
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowCollegeCodeHint(false)}
              style={{
                paddingVertical: 16, alignItems: "center",
                borderTopWidth: 1, borderTopColor: `${theme.border}30`,
              }}
            >
              <Text style={{ color: theme.accent || theme.accent, fontWeight: "700", fontSize: 14 }}>Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingVertical: 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={{
              flex: 1, justifyContent: "center", alignItems: "center",
              paddingHorizontal: 24,
              opacity: fadeAnim,
              transform: [{ translateY: cardSlide }],
            }}
          >
            {/* ─── Header ─── */}
            <View style={{ alignItems: "center", marginBottom: 20 }}>
              <View
                style={{
                  width: 56, height: 56, borderRadius: 16,
                  backgroundColor: `${theme.accent || theme.accent}15`,
                  alignItems: "center", justifyContent: "center",
                  marginBottom: 12,
                  borderWidth: 1.5, borderColor: `${theme.accent || theme.accent}25`,
                }}
              >
                <Text style={{ fontSize: 24 }}>📝</Text>
              </View>
              <Text style={{ fontSize: 22, fontWeight: "800", color: theme.text, letterSpacing: -0.5 }}>
                Create Account
              </Text>
              <Text style={{ fontSize: 12, color: theme.textLight, marginTop: 4, fontWeight: "500" }}>
                Join Placely and start your journey
              </Text>
            </View>

            {/* ─── Registration Card ─── */}
            <View
              style={{
                width: "100%", maxWidth: 400,
                backgroundColor: theme.card,
                borderRadius: 20, padding: 20,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: isDark ? 0.3 : 0.08,
                shadowRadius: 24, elevation: 8,
                borderWidth: 1, borderColor: `${theme.border}40`,
              }}
            >
              {/* Section Label */}
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 15, fontWeight: "700", color: theme.text, letterSpacing: -0.2 }}>
                  Personal Information
                </Text>
                <Text style={{ fontSize: 12, color: theme.textLight, marginTop: 3 }}>
                  Fill in your details to get started
                </Text>
              </View>

              {/* Name */}
              <InputField
                icon={User}
                label="Full Name"
                value={name}
                onChangeText={setName}
                placeholder="John Doe"
                fieldKey="name"
                autoCapitalize="words"
              />

              {/* Email */}
              <InputField
                icon={Mail}
                label="Email Address"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                fieldKey="email"
              />

              {/* Phone */}
              <InputField
                icon={Phone}
                label="Phone Number"
                value={phone}
                onChangeText={setPhone}
                placeholder="+91 98765 43210"
                keyboardType="phone-pad"
                fieldKey="phone"
              />

              {/* Password */}
              <InputField
                icon={Lock}
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Min. 6 characters"
                secureTextEntry={!showPassword}
                fieldKey="password"
                rightElement={
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={{ padding: 4 }}
                  >
                    {showPassword ? <EyeOff size={16} color={theme.textLight} /> : <Eye size={16} color={theme.textLight} />}
                  </TouchableOpacity>
                }
              />

              {/* Divider */}
              <View style={{ height: 1, backgroundColor: `${theme.border}30`, marginVertical: 6 }} />

              {/* Role Section Label */}
              <View style={{ marginBottom: 12, marginTop: 6 }}>
                <Text style={{ fontSize: 15, fontWeight: "700", color: theme.text, letterSpacing: -0.2 }}>
                  Account Type
                </Text>
                <Text style={{ fontSize: 12, color: theme.textLight, marginTop: 3 }}>
                  Select how you will use Placely
                </Text>
              </View>

              {/* Role Selector */}
              <View style={{ marginBottom: 14 }}>
                <TouchableOpacity
                  onPress={() => !loading && setShowRoleDropdown(!showRoleDropdown)}
                  disabled={loading}
                  activeOpacity={0.7}
                  style={{
                    flexDirection: "row", alignItems: "center",
                    borderWidth: 1.5,
                    borderColor: showRoleDropdown ? (theme.accent || theme.accent) : `${theme.border}80`,
                    borderRadius: 12,
                    backgroundColor: `${theme.background}80`,
                    paddingHorizontal: 12, height: 46, gap: 8,
                    opacity: loading ? 0.5 : 1,
                  }}
                >
                  <SelectedIcon size={16} color={showRoleDropdown ? (theme.accent || theme.accent) : theme.textLight} />
                  <Text style={{ flex: 1, color: role ? theme.text : `${theme.textLight}80`, fontSize: 14, fontWeight: role ? "500" : "400" }}>
                    {selectedRoleLabel}
                  </Text>
                  {showRoleDropdown
                    ? <ChevronUp size={16} color={theme.accent || theme.accent} />
                    : <ChevronDown size={16} color={theme.textLight} />
                  }
                </TouchableOpacity>

                {/* Animated Dropdown */}
                <Animated.View style={{ maxHeight: dropdownMaxHeight, overflow: "hidden", marginTop: showRoleDropdown ? 6 : 0 }}>
                  <View
                    style={{
                      borderRadius: 12, borderWidth: 1, borderColor: `${theme.border}60`,
                      backgroundColor: theme.card, overflow: "hidden",
                      shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.1, shadowRadius: 12, elevation: 6,
                    }}
                  >
                    {roles.map((r, idx) => {
                      const RoleIcon = r.icon;
                      const isSelected = role === r.value;
                      const isLast = idx === roles.length - 1;
                      return (
                        <TouchableOpacity
                          key={r.value}
                          onPress={() => { setRole(r.value); setShowRoleDropdown(false); }}
                          activeOpacity={0.6}
                          style={{
                            flexDirection: "row", alignItems: "center",
                            paddingVertical: 10, paddingHorizontal: 14,
                            backgroundColor: isSelected ? `${theme.accent || theme.accent}10` : "transparent",
                            borderBottomWidth: isLast ? 0 : 1,
                            borderBottomColor: `${theme.border}30`, gap: 10,
                          }}
                        >
                          <View
                            style={{
                              width: 30, height: 30, borderRadius: 8,
                              backgroundColor: isSelected ? `${theme.accent || theme.accent}18` : `${theme.border}25`,
                              alignItems: "center", justifyContent: "center",
                            }}
                          >
                            <RoleIcon size={15} color={isSelected ? (theme.accent || theme.accent) : theme.textLight} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 13, fontWeight: isSelected ? "700" : "500", color: isSelected ? (theme.accent || theme.accent) : theme.text }}>
                              {r.label}
                            </Text>
                            <Text style={{ fontSize: 10, color: theme.textLight, marginTop: 1 }}>{r.sublabel}</Text>
                          </View>
                          {isSelected && (
                            <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: theme.accent || theme.accent, alignItems: "center", justifyContent: "center" }}>
                              <Text style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}>✓</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </Animated.View>
              </View>

              {/* ─── Conditional Fields ─── */}
              {role === "students" && (
                <>
                  <View style={{ height: 1, backgroundColor: `${theme.border}30`, marginBottom: 12 }} />
                  <Text style={{ fontSize: 13, fontWeight: "700", color: theme.text, marginBottom: 12, letterSpacing: -0.2 }}>
                    Student Details
                  </Text>
                  <InputField icon={Hash} label="USN" value={usn} onChangeText={setUsn} placeholder="e.g. 1VI22CS001" fieldKey="usn" autoCapitalize="characters" />
                  
                  {/* ✅ College Lookup Section */}
                  <View style={{ marginBottom: 16 }}>
                    <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 8 }}>
                      College
                    </Text>
                    <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
                      <View style={{ flex: 1 }}>
                        <TextInput
                          placeholder="Click refresh button to lookup"
                          value={collegeNameFromUSN}
                          editable={false}
                          style={{
                            borderWidth: 1,
                            borderColor: theme.border,
                            borderRadius: 12,
                            paddingHorizontal: 12,
                            paddingVertical: 12,
                            backgroundColor: theme.card,
                            color: theme.textLight,
                            fontSize: 14,
                          }}
                          placeholderTextColor={theme.textLight}
                        />
                      </View>
                      <TouchableOpacity
                        onPress={lookupCollegeByUSN}
                        disabled={lookingUpUSN || usn.length < 10 || usn === lastLookedUpUSN}
                        style={{
                          paddingHorizontal: 16,
                          paddingVertical: 12,
                          backgroundColor: lookingUpUSN || usn.length < 10 || usn === lastLookedUpUSN ? `${getButtonBgColor()}60` : getButtonBgColor(),
                          borderRadius: 12,
                          justifyContent: "center",
                          alignItems: "center",
                          marginBottom: 0,
                        }}
                      >
                        <Text style={{ color: getButtonTextColor(), fontWeight: "600", fontSize: 13 }}>
                          {lookingUpUSN ? "..." : "⟳"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {usnLookupError && (
                      <Text style={{ color: "#EF4444", fontSize: 12, marginTop: 6 }}>
                        {usnLookupError}
                      </Text>
                    )}
                    {lastLookedUpUSN && usn === lastLookedUpUSN && (
                      <Text style={{ color: theme.accent, fontSize: 12, marginTop: 6 }}>
                        ✓ Locked - Change USN to lookup again
                      </Text>
                    )}
                  </View>

                  {/* Department - Auto-populated from USN lookup */}
                  <View style={{ marginBottom: 16 }}>
                    <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 8 }}>
                      Department
                    </Text>
                    <TextInput
                      placeholder="Populated after college lookup"
                      value={department}
                      editable={false}
                      style={{
                        borderWidth: 1,
                        borderColor: theme.border,
                        borderRadius: 12,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        backgroundColor: theme.card,
                        color: department ? theme.text : theme.textLight,
                        fontSize: 14,
                      }}
                      placeholderTextColor={theme.textLight}
                    />
                  </View>
                 {/* Skills Dropdown */}
<View style={{ marginBottom: 16 }}>
  <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 8 }}>
    Skills
  </Text>
  
  <TouchableOpacity
    onPress={() => setSkillsDropdownOpen(!skillsDropdownOpen)}
    style={{
      borderWidth: 1,
      borderColor: focusedField === "skills" ? theme.accent : theme.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 12,
      backgroundColor: theme.card,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    }}
  >
    <Text style={{ color: skills.length > 0 ? theme.text : theme.textLight }}>
      {skills.length > 0 ? `${skills.length} skills selected` : " e.g.Java, Python, C++..."}
    </Text>
    <ChevronDown size={20} color={theme.accent} />
  </TouchableOpacity>

  {/* Selected Skills Tags */}
  {skills.length > 0 && (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
      {skills.map((skill) => (
        <View
          key={skill}
          style={{
            backgroundColor: theme.background,
            color: theme.text,
            borderRadius: 20,
            paddingHorizontal: 12,
            paddingVertical: 6,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>
            {skill}
          </Text>
          <TouchableOpacity onPress={() => removeSkill(skill)}>
            <X size={14} color="#fff" />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  )}

  {/* Dropdown Menu */}
  {skillsDropdownOpen && (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border,
        borderRadius: 12,
        marginTop: 8,
        backgroundColor: theme.card,
        maxHeight: 250,
      }}
    >
      <TextInput
        placeholder="Search skills..."
        value={skillSearchQuery}
        onChangeText={setSkillSearchQuery}
        style={{
          borderBottomWidth: 1,
          borderColor: theme.border,
          padding: 12,
          color: theme.text,
        }}
      />
      <ScrollView nestedScrollEnabled style={{ maxHeight: 200 }}>
        {getFilteredSkills().length > 0 ? (
          getFilteredSkills().map((skill) => (
            <TouchableOpacity
              key={skill.name}
              onPress={() => addSkill(skill.name)}
              style={{
                padding: 12,
                borderBottomWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Text style={{ color: theme.text, fontSize: 14 }}>
                {skill.name}
              </Text>
              <Text style={{ color: theme.textLight, fontSize: 12 }}>
                {skill.category}
              </Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={{ padding: 12, color: theme.textLight }}>
            No more skills available
          </Text>
        )}
      </ScrollView>
    </View>
  )}
</View>
                </>
              )}

              {(role === "hods" || role === "placeofficers") && (
                <View style={{ marginBottom: 14 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: "600", color: theme.text, letterSpacing: 0.2 }}>
                      College Code
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowCollegeCodeHint(true)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <HelpCircle size={14} color={theme.accent || theme.accent} />
                    </TouchableOpacity>
                  </View>
                  <View
                    style={{
                      flexDirection: "row", alignItems: "center",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <View
                      style={{
                        flex: 1,
                        flexDirection: "row", alignItems: "center",
                        borderWidth: 1.5,
                        borderColor: focusedField === "collegecode" ? (theme.accent || theme.accent) : `${theme.border}80`,
                        borderRadius: 12,
                        backgroundColor: `${theme.background}80`,
                        paddingHorizontal: 12, height: 46, gap: 8,
                      }}
                    >
                      <Building2 size={16} color={focusedField === "collegecode" ? (theme.accent || theme.accent) : theme.textLight} />
                      <TextInput
                        value={collegeCode}
                        onChangeText={setCollegeCode}
                        placeholder="e.g. VI"
                        placeholderTextColor={`${theme.textLight}80`}
                        autoCapitalize="characters"
                        editable={!loading}
                        onFocus={() => setFocusedField("collegecode")}
                        onBlur={() => setFocusedField(null)}
                        style={{ flex: 1, color: theme.text, fontSize: 14, paddingVertical: 0, fontWeight: "600", letterSpacing: 1 }}
                      />
                    </View>
                    
                    {/* ✅ Lookup button */}
                    <TouchableOpacity
                      onPress={lookupCollegeByCode}
                      disabled={lookingUpCollege || collegeCode.length === 0 || collegeCode === lastLookedUpCollege}
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                        backgroundColor: lookingUpCollege || collegeCode.length === 0 || collegeCode === lastLookedUpCollege ? `${getButtonBgColor()}60` : getButtonBgColor(),
                        borderRadius: 12,
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <Text style={{ color: getButtonTextColor(), fontWeight: "600", fontSize: 20 }}>
                        {lookingUpCollege ? "..." : "⟳"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  
                  {collegeLookupError && (
                    <Text style={{ color: "#EF4444", fontSize: 12, marginBottom: 8 }}>
                      {collegeLookupError}
                    </Text>
                  )}
                  {lastLookedUpCollege && collegeCode === lastLookedUpCollege && (
                    <Text style={{ color: theme.accent, fontSize: 12, marginBottom: 8 }}>
                      ✓ Locked - Change college code to lookup again
                    </Text>
                  )}
                  
                  {/* ✅ Department dropdown - shows department NAMES */}
                  {departmentList.length > 0 && (
                    <View>
                      <Text style={{ fontSize: 12, fontWeight: "600", color: theme.text, marginBottom: 6, letterSpacing: 0.2 }}>
                        Department
                      </Text>
                      <TouchableOpacity
                        onPress={() => setFocusedField(focusedField === "department" ? null : "department")}
                        style={{
                          borderWidth: 1.5,
                          borderColor: focusedField === "department" ? theme.accent : `${theme.border}80`,
                          borderRadius: 12,
                          backgroundColor: theme.card,
                          paddingHorizontal: 12,
                          paddingVertical: 12,
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Text style={{ color: selectedDepartmentName ? theme.text : theme.textLight, fontSize: 14 }}>
                          {selectedDepartmentName || "Select Department"}
                        </Text>
                        <ChevronDown size={16} color={theme.accent} />
                      </TouchableOpacity>
                      
                      {focusedField === "department" && (
                        <View
                          style={{
                            borderWidth: 1,
                            borderColor: theme.border,
                            borderRadius: 12,
                            marginTop: 6,
                            backgroundColor: theme.card,
                            maxHeight: 200,
                          }}
                        >
                          <ScrollView nestedScrollEnabled>
                            {departmentList.map((dept) => (
                              <TouchableOpacity
                                key={dept.code}
                                onPress={() => {
                                  setSelectedDepartmentName(dept.code); // Display code
                                  setDepartment(dept.code); // Store code
                                  setFocusedField(null);
                                }}
                                style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: `${theme.border}30` }}
                              >
                                <Text style={{ color: theme.text, fontSize: 14, fontWeight: "500" }}>
                                  {dept.code}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              )}

              {/* ─── Terms Checkbox ─── */}
              <TouchableOpacity
                onPress={() => setTermsAccepted(!termsAccepted)}
                disabled={loading}
                activeOpacity={0.7}
                style={{
                  flexDirection: "row", alignItems: "flex-start",
                  marginBottom: 18, marginTop: 4,
                  padding: 12, borderRadius: 12,
                  backgroundColor: termsAccepted ? `${theme.accent || theme.accent}08` : `${theme.border}15`,
                  borderWidth: 1,
                  borderColor: termsAccepted ? `${theme.accent || theme.accent}30` : `${theme.border}30`,
                  opacity: loading ? 0.5 : 1,
                }}
              >
                <View
                  style={{
                    width: 20, height: 20,
                    borderWidth: 2,
                    borderColor: termsAccepted ? (theme.accent || theme.accent) : `${theme.border}80`,
                    borderRadius: 6,
                    backgroundColor: termsAccepted ? (theme.black  || theme.accent) : "transparent",
                    justifyContent: "center", alignItems: "center",
                    marginRight: 10, marginTop: 1, flexShrink: 0,
                  }}
                >
                  {termsAccepted && <Check size={12} color="#fff" strokeWidth={3} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontSize: 12, lineHeight: 18 }}>
                    I have read and agree to the{" "}
                    <Text
                      style={{ color: theme.accent || theme.accent, fontWeight: "700" }}
                      onPress={() => !loading && setShowTermsModal(true)}
                    >
                      Terms & Conditions
                    </Text>
                    {" "}and{" "}
                    <Text
                      style={{ color: theme.accent || theme.accent, fontWeight: "700" }}
                      onPress={() => !loading && setShowTermsModal(true)}
                    >
                      Privacy Policy
                    </Text>
                  </Text>
                </View>
              </TouchableOpacity>

              {/* ─── Register Button ─── */}
              <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                <TouchableOpacity
                  onPress={handleRegister}
                  disabled={loading || !termsAccepted}
                  activeOpacity={0.8}
                  style={{
                    width: "100%", height: 46, borderRadius: 12,
                    backgroundColor: (loading || !termsAccepted)
                      ? `${theme.accent || theme.accent}40`
                      : (theme.black || theme.accent),
                    alignItems: "center", justifyContent: "center",
                    flexDirection: "row", gap: 8,
                    shadowColor: theme.accent || theme.accent,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: (loading || !termsAccepted) ? 0 : 0.3,
                    shadowRadius: 8,
                    elevation: (loading || !termsAccepted) ? 0 : 4,
                  }}
                >
                  {loading ? (
                    <>
                      <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: "#ffffff50", borderTopColor: "#fff" }} />
                      <Text style={{ color: "#fff", fontSize: 15, fontWeight: "700" }}>Creating account...</Text>
                    </>
                  ) : (
                    <Text style={{ color: "#fff", fontSize: 15, fontWeight: "700", letterSpacing: 0.3 }}>
                      Create Account
                    </Text>
                  )}
                </TouchableOpacity>
              </Animated.View>

              {/* ─── Login Link ─── */}
              <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 18, gap: 4 }}>
                <Text style={{ fontSize: 13, color: theme.textLight }}>Already have an account?</Text>
                <TouchableOpacity onPress={() => router.push("/Login")} disabled={loading} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: theme.accent || theme.accent }}>Sign In</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Copyright */}
            <Text style={{ fontSize: 11, color: `${theme.textLight}80`, textAlign: "center", marginTop: 20, marginBottom: 8 }}>
              © 2025 Placely. All rights reserved.
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}