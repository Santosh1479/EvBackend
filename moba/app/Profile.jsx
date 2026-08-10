import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Modal,
  RefreshControl,
  Dimensions,
  Linking,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import StorageManager from "../utils/StorageManager";
import { useTheme } from "../context/ThemeContext";
import { apiClient, logoutUser } from "../lib/api";
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { DeviceEventEmitter } from "react-native";
import SafeScreen from "../components/SafeScreen";
import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { EventUpdateEmitter } from "@/utils/EventUpdateEmitter";
import engineeringSkills from "../data/engineeringSkills.json";

import {
  showSuccess,
  showError,
  showInfo,
  getErrorMessage,
  mapErrorToStatus,
} from "../utils/showToast";
import { useGlobalError } from "./_layout";

export default function Profile() {
  const { theme,isDark } = useTheme();
  const { setGlobalError } = useGlobalError();
  const router = useRouter();

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [role, setRole] = useState("students");
  const [isEditingSkills, setIsEditingSkills] = useState(false);
  const [showSkillsModal, setShowSkillsModal] = useState(false);
  const [skills, setSkills] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [updatingSkills, setUpdatingSkills] = useState(false);

  const [showProfileUpdateModal, setShowProfileUpdateModal] = useState(false);
  const [updatingProfileModal, setUpdatingProfileModal] = useState(false);
  const [isPromoted, setIsPromoted] = useState("No");
  const [newCgpa, setNewCgpa] = useState("");
  const [newActiveBacklogCount, setNewActiveBacklogCount] = useState("");
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [newHistoryBacklogs, setNewHistoryBacklogs] = useState("No");

  const [showImageEditor, setShowImageEditor] = useState(false);
  const [tempImage, setTempImage] = useState(null);
  const [rotation, setRotation] = useState(0);
  const [flip, setFlip] = useState({ horizontal: false, vertical: false });
  const [isUploadingPic, setIsUploadingPic] = useState(false);
  const { width: screenWidth } = Dimensions.get("window");

  useFocusEffect(
    React.useCallback(() => {
      loadProfileFromCache();
      DeviceEventEmitter.emit("refresh-topbar");
    }, []),
  );

  const loadProfileFromCache = async () => {
    try {
      setLoading(true);
      const storedRole =
        (await AsyncStorage.getItem("role"))?.toLowerCase() || "students";
      setRole(storedRole);

      const cachedProfile = await AsyncStorage.getItem("cachedStudentProfile");
      if (cachedProfile) {
        const profileObj = JSON.parse(cachedProfile);
        setProfileData(profileObj);
        setSkills(profileObj.skills || []);

        if (profileObj.verfiy_update_access === true) {
          await AsyncStorage.setItem("verfiy_update_access", "true");
        } else {
          await AsyncStorage.removeItem("verfiy_update_access");
        }
      } else {
        await fetchProfileFromAPI(storedRole);
      }
    } catch (error) {
      const errorMsg = getErrorMessage(error);
      showError(`Failed to load profile: ${errorMsg}`);

      const storedRole =
        (await AsyncStorage.getItem("role"))?.toLowerCase() || "students";
      await fetchProfileFromAPI(storedRole);
    } finally {
      setLoading(false);
    }
  };

const fetchProfileFromAPI = async (storedRole) => {
  try {
    // Students: data already fetched from home.jsx dashboard call
    // Just read from cache
    if (storedRole === "students") {
      const cachedData = await AsyncStorage.getItem("cachedStudentProfile");
      if (cachedData) {
        const profilePayload = JSON.parse(cachedData);
        
        // ✅ Get existing profile from storage (not state) for comparison
        const existingProfileStr = await AsyncStorage.getItem("cachedStudentProfile");
        const existingProfile = existingProfileStr ? JSON.parse(existingProfileStr) : null;
        
        if (existingProfile) {
          // Plan upgrade detection (college → pro requires logout)
          if (existingProfile.plan === "college" && profilePayload.plan === "pro") {
            console.log(`[Profile] 🎯 PLAN UPGRADED: ${existingProfile.plan} → ${profilePayload.plan}`);
            showError("Plan upgraded! Please login again to activate PRO features.");
            await logoutUser();
            setTimeout(() => router.replace("/(auth)/login"), 800);
            return;
          }
          
          // Semester change detection (trigger FCM refresh)
          if (String(existingProfile.currentSemester) !== String(profilePayload.currentSemester)) {
            console.log(`[Profile] 📱 Semester changed: ${existingProfile.currentSemester} → ${profilePayload.currentSemester}`);
            // Fire and forget FCM update
            apiClient.post('/students/fcm-token/force-update', {
              collegeId: profilePayload.collegeId,
              semester: profilePayload.currentSemester,
              department: profilePayload.department
            }).catch((err) => {
              console.warn('[Profile] FCM refresh failed:', err.message);
            });
          }
        }
        
        setProfileData(profilePayload);
        setSkills(profilePayload.skills || []);
        if (profilePayload.verfiy_update_access === true) {
          await AsyncStorage.setItem("verfiy_update_access", "true");
        } else {
          await AsyncStorage.removeItem("verfiy_update_access");
        }
        return;
      }
    }

    // Other roles: make API call to their profile endpoint
    const token = await StorageManager.getItem("access_token");
    if (!token) {
      showError("User not authenticated. Please log in again.");
      return;
    }

    const endpoint = `/${storedRole}/profile`;
    const response = await apiClient.get(endpoint, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const profilePayload = response.data;
    
    // ✅ Get existing profile from storage (not state) for comparison
    const existingProfileStr = await AsyncStorage.getItem("cachedStudentProfile");
    const existingProfile = existingProfileStr ? JSON.parse(existingProfileStr) : null;
    
    if (existingProfile) {
      // Plan upgrade detection (college → pro requires logout)
      if (existingProfile.plan === "college" && profilePayload.plan === "pro") {
        console.log(`[Profile] 🎯 PLAN UPGRADED: ${existingProfile.plan} → ${profilePayload.plan}`);
        showError("Plan upgraded! Please login again to activate PRO features.");
        await logoutUser();
        setTimeout(() => router.replace("/(auth)/login"), 800);
        return;
      }
      
      // Semester change detection (trigger FCM refresh)
      if (String(existingProfile.currentSemester) !== String(profilePayload.currentSemester)) {
        console.log(`[Profile] 📱 Semester changed: ${existingProfile.currentSemester} → ${profilePayload.currentSemester}`);
        // Fire and forget FCM update
        apiClient.post('/students/fcm-token/force-update', {
          collegeId: profilePayload.collegeId,
          semester: profilePayload.currentSemester,
          department: profilePayload.department
        }).catch((err) => {
          console.warn('[Profile] FCM refresh failed:', err.message);
        });
      }
    }
    
    await AsyncStorage.setItem("cachedStudentProfile", JSON.stringify(profilePayload));
    setProfileData(profilePayload);
    setSkills(profilePayload.skills || []);

    if (profilePayload.verfiy_update_access === true) {
      await AsyncStorage.setItem("verfiy_update_access", "true");
    } else {
      await AsyncStorage.removeItem("verfiy_update_access");
    }
  } catch (error) {
    const errorMsg = getErrorMessage(error);
    showError(errorMsg);
  }
};

  const onRefreshProfile = async () => {
    try {
      setRefreshing(true);
      const storedRole =
        (await AsyncStorage.getItem("role"))?.toLowerCase() || "students";

      await fetchProfileFromAPI(storedRole);
      showSuccess("Profile refreshed successfully!");
    } catch (error) {
      const errorMsg = getErrorMessage(error);
      showError(errorMsg);
    } finally {
      setRefreshing(false);
    }
  };

  const getAllSkillsWithCategory = () => {
    const allSkills = [];

    engineeringSkills.commonSkills.forEach((skill) => {
      allSkills.push({ skill, category: "Common Skills" });
    });

    Object.entries(engineeringSkills).forEach(([key, value]) => {
      if (key === "commonSkills") return;

      if (Array.isArray(value)) {
        value.forEach((skill) => {
          allSkills.push({
            skill,
            category: key.replace(/_/g, " ").toUpperCase(),
          });
        });
      } else if (typeof value === "object" && value !== null) {
        Object.entries(value).forEach(([subKey, subValue]) => {
          if (Array.isArray(subValue)) {
            subValue.forEach((skill) => {
              allSkills.push({
                skill,
                category:
                  `${key.replace(/_/g, " ")} - ${subKey.replace(/_/g, " ")}`.toUpperCase(),
              });
            });
          }
        });
      }
    });

    return allSkills;
  };

  const getFilteredSkills = () => {
    let allSkills = getAllSkillsWithCategory();

    if (searchQuery.trim()) {
      allSkills = allSkills.filter((item) =>
        item.skill.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    if (selectedCategory) {
      allSkills = allSkills.filter(
        (item) => item.category === selectedCategory,
      );
    }

    return allSkills;
  };

  const getCategories = () => {
    const categories = new Set();

    categories.add("Common Skills");

    Object.entries(engineeringSkills).forEach(([key, value]) => {
      if (key === "commonSkills") return;

      if (Array.isArray(value)) {
        categories.add(key.replace(/_/g, " ").toUpperCase());
      } else if (typeof value === "object" && value !== null) {
        Object.keys(value).forEach((subKey) => {
          categories.add(
            `${key.replace(/_/g, " ")} - ${subKey.replace(/_/g, " ")}`.toUpperCase(),
          );
        });
      }
    });

    return Array.from(categories).sort();
  };

  const addSkill = (skillName) => {
    if (skills.includes(skillName)) {
      showError("Skill already exists");
      return;
    }

    const updatedSkills = [...skills, skillName];
    setSkills(updatedSkills);
    setSearchQuery("");
    setSelectedCategory(null);
  };

  const removeSkill = (skillToRemove) => {
    const updatedSkills = skills.filter((skill) => skill !== skillToRemove);
    setSkills(updatedSkills);
  };

  const updateSkills = async () => {
    try {
      setUpdatingSkills(true);
      const token = await StorageManager.getItem("access_token");

      if (!token) {
        showError("User not authenticated. Please log in again.");
        return;
      }

      const payload = { skills };

      const response = await apiClient.put(`/students/profile`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const updatedProfile = response.data;
      await AsyncStorage.setItem(
        "cachedStudentProfile",
        JSON.stringify(updatedProfile),
      );

      setProfileData(updatedProfile);
      showSuccess("Skills updated successfully");
      setShowSkillsModal(false);
      setIsEditingSkills(false);
      setSearchQuery("");
      setSelectedCategory(null);
    } catch (error) {
      if (
        error.isTimeout ||
        error.code === "TIMEOUT" ||
        error.isNetworkError ||
        error.code === "NETWORK_ERROR"
      ) {
        setGlobalError(mapErrorToStatus(error));
        return;
      }

      const errorMsg = getErrorMessage(error);
      showError(errorMsg);
    } finally {
      setUpdatingSkills(false);
    }
  };

  const handleOpenSkillsModal = () => {
    setSkills(profileData.skills || []);
    setSearchQuery("");
    setSelectedCategory(null);
    setShowSkillsModal(true);
  };

  const handleProfileUpdate = () => {
    setIsPromoted("No");
    setShowProfileUpdateModal(true);
  };

  const handlePromotionSelection = () => {
    if (isPromoted === "") {
      showError("Please select promotion status");
      return;
    }
    setNewCgpa(profileData.gpa ? profileData.gpa.toString() : "");
    setNewActiveBacklogCount(
      profileData.activeCount ? profileData.activeCount.toString() : "",
    );
    setNewHistoryBacklogs(profileData.historyBacklogs || "No");
    setShowProfileUpdateModal(false);
    setShowDetailsModal(true);
  };

  const submitProfileUpdate = async () => {
    try {
      const cgpaVal = (newCgpa?.trim() || "").toString();
      const backlogVal = (newActiveBacklogCount?.trim() || "0").toString();

      if (!cgpaVal) {
        showError("Please enter CGPA");
        return;
      }

      const cgpa = parseFloat(cgpaVal);
      const backlogCount = parseInt(backlogVal) || 0;

      if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
        showError("CGPA must be between 0 and 10");
        return;
      }

      setUpdatingProfileModal(true);

      const token = await StorageManager.getItem("access_token");

      if (!token) {
        showError("Authentication token not found");
        setUpdatingProfileModal(false);
        return;
      }

      const newSemester =
        isPromoted === "Yes"
          ? profileData.currentSemester + 1
          : profileData.currentSemester;

      const payload = {};
      if (Number(profileData.gpa) !== Number(cgpa)) {
        payload.cgpa = parseFloat(cgpa);
      }
      if (Number(profileData.currentSemester) !== Number(newSemester)) {
        payload.currentSemester = newSemester;
      }
      if (
        (profileData.historyBacklogs || "No") !== (newHistoryBacklogs || "No")
      ) {
        payload.historyBacklogs = newHistoryBacklogs;
      }

      const activeBacklogsValue = backlogCount > 0 ? "Yes" : "No";
      if (String(profileData.activeCount) !== String(backlogCount)) {
        payload.activeCount = backlogCount;
        payload.activeBacklogs = activeBacklogsValue;
      }

      if (Object.keys(payload).length === 0) {
        showInfo("No changes to submit");
        setShowDetailsModal(false);
        setUpdatingProfileModal(false);
        return;
      }

      console.log("[submitProfileUpdate] Sending payload:", payload);

      const response = await apiClient.put(
        `/students/request-profile-update`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const updatedProfile = response.data.student;
      if (updatedProfile) {
        await AsyncStorage.setItem(
          "cachedProfileData",
          JSON.stringify(updatedProfile),
        );
        setProfileData(updatedProfile);
      }

      console.log("[submitProfileUpdate] ✅ Update successful");

      showSuccess("Profile update request submitted for verification");

      setShowDetailsModal(false);
      setShowProfileUpdateModal(false);
      setIsPromoted("No");
      setNewCgpa("");
      setNewActiveBacklogCount("");
      setNewHistoryBacklogs("No");
    } catch (error) {
      console.error("[submitProfileUpdate] Error:", error);

      if (
        error.isTimeout ||
        error.code === "TIMEOUT" ||
        error.isNetworkError ||
        error.code === "NETWORK_ERROR"
      ) {
        setGlobalError(mapErrorToStatus(error));
      } else {
        const errorMsg =
          error.response?.data?.errors?.[0] ||
          error.response?.data?.error ||
          getErrorMessage(error);
        showError(errorMsg);
      }
    } finally {
      setUpdatingProfileModal(false);
    }
  };

  const getStatusBadge = (status) => {
    if (!status) return null;

    const configs = {
      pending: {
        bg: "#FFFBEB",
        color: "#D97706",
        border: "#FDE68A",
        icon: "schedule",
        label: "Pending Review",
      },
      CR_verifed: {
        bg: "#F0FDF4",
        color: "#16A34A",
        border: "#BBF7D0",
        icon: "check-circle",
        label: "Verified",
      },
      approved: {
        bg: "#F0FDF4",
        color: "#16A34A",
        border: "#BBF7D0",
        icon: "check-circle",
        label: "Verified",
      },
      rejected: {
        bg: "#FEF2F2",
        color: "#DC2626",
        border: "#FECACA",
        icon: "cancel",
        label: "Rejected",
      },
    };

    const config = configs[status];
    if (!config) return null;

    return (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: config.bg,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 6,
          gap: 4,
          alignSelf: "flex-start",
          borderWidth: 1,
          borderColor: config.border,
        }}
      >
        <MaterialIcons name={config.icon} size={13} color={config.color} />
        <Text
          style={{ fontSize: 11, fontWeight: "600", color: config.color }}
        >
          {config.label}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeScreen>
        <View
          style={{
            flex: 1,
            backgroundColor: theme.background,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <ActivityIndicator size="large" color={theme.accent} />
          <Text
            style={{ color: theme.textLight, marginTop: 12, fontSize: 13 }}
          >
            Loading Profile...
          </Text>
        </View>
      </SafeScreen>
    );
  }

  const getInitial = () => {
    return profileData?.name ? profileData.name.charAt(0).toUpperCase() : "S";
  };

  const isPro = profileData?.plan === "pro" || profileData?.userPlan === "pro";

  const handleUploadProfilePic = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        showError("Permission needed to access photos");
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: false,
      });

      if (res.cancelled || res.assets?.length === 0) {
        return;
      }

      const selectedUri = res.uri || res.assets?.[0]?.uri;

      if (selectedUri) {
        const manipulatedImage = await ImageManipulator.manipulateAsync(
          selectedUri,
          [{ resize: { width: 800 } }],
          { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG },
        );

        setTempImage(manipulatedImage.uri);
        setRotation(0);
        setFlip({ horizontal: false, vertical: false });
        setShowImageEditor(true);
      }
    } catch (err) {
      const errorMsg = getErrorMessage(err);
      showError(`Failed to pick image: ${errorMsg}`);
    }
  };

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleFlipH = () => {
    setFlip((prev) => ({ ...prev, horizontal: !prev.horizontal }));
  };

  const handleFlipV = () => {
    setFlip((prev) => ({ ...prev, vertical: !prev.vertical }));
  };

  const handleDoneEditing = async () => {
    if (!tempImage) return;

    setIsUploadingPic(true);
    try {
      const formData = new FormData();

      const uriParts = tempImage.split(".");
      const fileType = uriParts[uriParts.length - 1];

      formData.append("avatar", {
        uri: tempImage,
        name: `profile_${Date.now()}.${fileType}`,
        type: `image/${fileType === "jpg" ? "jpeg" : fileType}`,
      });

      const uploadRes = await apiClient.post(
        "/students/upload-avatar",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          timeout: 30000,
        },
      );

      const updatedProfile = {
        ...profileData,
        profilePic: uploadRes.data.url || uploadRes.data.profilePic,
      };
      await AsyncStorage.setItem(
        "cachedStudentProfile",
        JSON.stringify(updatedProfile),
      );

      setProfileData(updatedProfile);

      EventUpdateEmitter.emitProfileUpdate(updatedProfile);
      EventUpdateEmitter.emitAvatarChange(
        uploadRes.data.url || uploadRes.data.profilePic,
      );

      setShowImageEditor(false);
      setTempImage(null);

      showSuccess("Profile picture updated successfully!");
    } catch (err) {
      if (
        err.isTimeout ||
        err.code === "TIMEOUT" ||
        err.isNetworkError ||
        err.code === "NETWORK_ERROR"
      ) {
        setGlobalError(mapErrorToStatus(err));
        return;
      }

      const errorMsg = getErrorMessage(err);
      showError(errorMsg);
    } finally {
      setIsUploadingPic(false);
    }
  };

  const handleCancelEditing = () => {
    setTempImage(null);
    setRotation(0);
    setFlip({ horizontal: false, vertical: false });
    setShowImageEditor(false);
  };

  // Section icon mapping
  const sectionIcons = {
    "Personal Information": "person-outline",
    "Academic Information": "school",
    "Educational Background": "menu-book",
    "Academic Performance": "trending-up",
    "Placement Information": "work-outline",
    "Career Interests": "explore",
    "Contact Information": "phone",
    Skills: "build",
    "Profile Update": "sync",
  };

  return (
    <SafeScreen>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 20}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefreshProfile}
                tintColor={theme.accent}
                title="Pull to refresh profile"
                titleColor={theme.text}
              />
            }
          >
            {profileData ? (
              <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
                {/* ========== PROFILE HEADER ========== */}
                <View
                  style={{
                    backgroundColor: theme.card,
                    borderRadius: 16,
                    overflow: "hidden",
                    marginBottom: 20,
                    borderWidth: 1,
                    borderColor: isPro ? "#FDE68A" : theme.border,
                  }}
                >
                  {/* Top section with avatar */}
                  <View
                    style={{
                      padding: 24,
                      alignItems: "center",
                      borderBottomWidth: 1,
                      borderBottomColor: theme.border,
                    }}
                  >
                    {/* Pro Badge */}
                    {isPro && (
                      <View
                        style={{
                          position: "absolute",
                          top: 14,
                          right: 14,
                          backgroundColor: "#FEF3C7",
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 6,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                          borderWidth: 1,
                          borderColor: "#FDE68A",
                        }}
                      >
                        <MaterialCommunityIcons
                          name="crown"
                          size={13}
                          color="#D97706"
                        />
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "700",
                            color: "#D97706",
                            letterSpacing: 0.5,
                          }}
                        >
                          PRO
                        </Text>
                      </View>
                    )}

                    {/* Avatar */}
                    <View
                      style={{
                        width: 88,
                        height: 88,
                        borderRadius: 44,
                        backgroundColor: `${theme.accent}15`,
                        borderWidth: 2.5,
                        borderColor: isPro ? "#FDE68A" : `${theme.accent}30`,
                        justifyContent: "center",
                        alignItems: "center",
                        marginBottom: 14,
                        overflow: "hidden",
                      }}
                    >
                      {profileData.profilePic ? (
                        <Image
                          source={{ uri: profileData.profilePic }}
                          style={{ width: 88, height: 88, borderRadius: 44 }}
                        />
                      ) : (
                        <Text
                          style={{
                            fontSize: 36,
                            fontWeight: "800",
                            color: theme.accent,
                          }}
                        >
                          {getInitial()}
                        </Text>
                      )}
                    </View>

                    {/* Name */}
                    <Text
                      style={{
                        fontSize: 20,
                        fontWeight: "700",
                        color: theme.text,
                        marginBottom: 4,
                        letterSpacing: 0.2,
                      }}
                    >
                      {profileData.name || "Student"}
                    </Text>

                    {/* USN */}
                    <Text
                      style={{
                        fontSize: 13,
                        color: theme.textLight,
                        marginBottom: 12,
                        fontWeight: "500",
                      }}
                    >
                      {profileData.usn || ""}
                    </Text>

                    {/* Status badges row */}
                    <View
                      style={{
                        flexDirection: "row",
                        gap: 8,
                        marginBottom: 16,
                        flexWrap: "wrap",
                        justifyContent: "center",
                      }}
                    >
                      {/* Approval badge */}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 6,
                          backgroundColor:
                            profileData.approval === "approved"
                              ? "#F0FDF4"
                              : "#FFFBEB",
                          borderWidth: 1,
                          borderColor:
                            profileData.approval === "approved"
                              ? "#BBF7D0"
                              : "#FDE68A",
                          gap: 4,
                        }}
                      >
                        <MaterialIcons
                          name={
                            profileData.approval === "approved"
                              ? "verified"
                              : "schedule"
                          }
                          size={13}
                          color={
                            profileData.approval === "approved"
                              ? "#16A34A"
                              : "#D97706"
                          }
                        />
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "600",
                            color:
                              profileData.approval === "approved"
                                ? "#16A34A"
                                : "#D97706",
                          }}
                        >
                          {profileData.approval === "approved"
                            ? "Verified"
                            : "Pending"}
                        </Text>
                      </View>

                      {/* Plan badge */}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 6,
                          backgroundColor: theme.background,
                          borderWidth: 1,
                          borderColor: theme.border,
                          gap: 4,
                        }}
                      >
                        <MaterialIcons
                          name={isPro ? "star" : "person"}
                          size={13}
                          color={theme.textLight}
                        />
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "600",
                            color: theme.textLight,
                          }}
                        >
                          {isPro ? "Premium" : "Standard"}
                        </Text>
                      </View>
                    </View>

                    {/* Profile pic button */}
                    {isPro ? (
                      <TouchableOpacity
                        onPress={handleUploadProfilePic}
                        activeOpacity={0.7}
                        style={{
                          backgroundColor: theme.accent,
                          paddingVertical: 10,
                          paddingHorizontal: 16,
                          borderRadius: 8,
                          alignItems: "center",
                          flexDirection: "row",
                          justifyContent: "center",
                          gap: 6,
                        }}
                      >
                        <MaterialIcons
                          name="camera-alt"
                          size={16}
                          color="#FFFFFF"
                        />
                        <Text
                          style={{
                            color: "#FFFFFF",
                            fontWeight: "600",
                            fontSize: 13,
                          }}
                        >
                          Change Photo
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <View
                        style={{
                          backgroundColor: theme.background,
                          borderWidth: 1,
                          borderColor: theme.border,
                          borderRadius: 8,
                          paddingVertical: 10,
                          paddingHorizontal: 14,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <MaterialIcons
                          name="lock"
                          size={13}
                          color={theme.textLight}
                        />
                        <Text
                          style={{
                            color: theme.textLight,
                            fontWeight: "500",
                            fontSize: 11,
                          }}
                        >
                          Photo upload available with Premium
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Quick stats row */}
                  <View
                    style={{
                      flexDirection: "row",
                      paddingVertical: 14,
                      paddingHorizontal: 16,
                    }}
                  >
                    <View
                      style={{ flex: 1, alignItems: "center" }}
                    >
                      <Text
                        style={{
                          fontSize: 18,
                          fontWeight: "700",
                          color: theme.text,
                        }}
                      >
                        {profileData.gpa ? profileData.gpa.toFixed(2) : "—"}
                      </Text>
                      <Text
                        style={{
                          fontSize: 11,
                          color: theme.textLight,
                          fontWeight: "500",
                          marginTop: 2,
                        }}
                      >
                        CGPA
                      </Text>
                    </View>
                    <View
                      style={{
                        width: 1,
                        backgroundColor: theme.border,
                      }}
                    />
                    <View
                      style={{ flex: 1, alignItems: "center" }}
                    >
                      <Text
                        style={{
                          fontSize: 18,
                          fontWeight: "700",
                          color: theme.text,
                        }}
                      >
                        {profileData.currentSemester || "—"}
                      </Text>
                      <Text
                        style={{
                          fontSize: 11,
                          color: theme.textLight,
                          fontWeight: "500",
                          marginTop: 2,
                        }}
                      >
                        Semester
                      </Text>
                    </View>
                    <View
                      style={{
                        width: 1,
                        backgroundColor: theme.border,
                      }}
                    />
                    <View
                      style={{ flex: 1, alignItems: "center" }}
                    >
                      <Text
                        style={{
                          fontSize: 18,
                          fontWeight: "700",
                          color: profileData.placed ? "#16A34A" : theme.text,
                        }}
                      >
                        {profileData.placed ? "Yes" : "No"}
                      </Text>
                      <Text
                        style={{
                          fontSize: 11,
                          color: theme.textLight,
                          fontWeight: "500",
                          marginTop: 2,
                        }}
                      >
                        Placed
                      </Text>
                    </View>
                  </View>
                </View>

                {/* ========== PERSONAL INFORMATION ========== */}
                <SectionHeader
                  title="Personal Information"
                  icon="person-outline"
                  theme={theme}
                />
                <InfoCard theme={theme}>
                  <InfoRow
                    icon="email"
                    label="Email"
                    value={profileData.email || "N/A"}
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="phone"
                    label="Phone"
                    value={profileData.phone || "N/A"}
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="badge"
                    label="USN"
                    value={profileData.usn || "N/A"}
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="account-balance"
                    label="Department"
                    value={profileData.department || "N/A"}
                    theme={theme}
                  />
                </InfoCard>

                {/* ========== ACADEMIC INFORMATION ========== */}
                <SectionHeader
                  title="Academic Information"
                  icon="school"
                  theme={theme}
                />
                <InfoCard theme={theme}>
                  <InfoRow
                    icon="calendar-today"
                    label="Current Semester"
                    value={
                      profileData.currentSemester
                        ? `Semester ${profileData.currentSemester}`
                        : "N/A"
                    }
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="grade"
                    label="CGPA"
                    value={
                      profileData.gpa ? profileData.gpa.toFixed(2) : "N/A"
                    }
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="account-balance"
                    label="Department"
                    value={profileData.department || "N/A"}
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="event"
                    label="Year of Passing"
                    value={profileData.yearOfPassOut || "N/A"}
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="login"
                    label="Entry Type"
                    value={profileData.entryType || "N/A"}
                    theme={theme}
                  />
                </InfoCard>

                {/* ========== EDUCATIONAL BACKGROUND ========== */}
                <SectionHeader
                  title="Educational Background"
                  icon="menu-book"
                  theme={theme}
                />
                <InfoCard theme={theme}>
                  <InfoRow
                    icon="school"
                    label="10th Board"
                    value={profileData.tenthBoard || "N/A"}
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="percent"
                    label="10th Percentage"
                    value={
                      profileData.tenthPercentage
                        ? `${profileData.tenthPercentage}%`
                        : "N/A"
                    }
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="event"
                    label="10th Year of Passing"
                    value={profileData.tenthYearOfPass || "N/A"}
                    theme={theme}
                  />

                  {profileData.entryType === "PUC" && (
                    <>
                      <Divider theme={theme} />
                      <InfoRow
                        icon="business"
                        label="PUC College"
                        value={profileData.pucCollege || "N/A"}
                        theme={theme}
                      />
                      <Divider theme={theme} />
                      <InfoRow
                        icon="percent"
                        label="PUC Percentage"
                        value={
                          profileData.pucPercentage
                            ? `${profileData.pucPercentage}%`
                            : "N/A"
                        }
                        theme={theme}
                      />
                    </>
                  )}

                  {profileData.entryType === "DIPLOMA" && (
                    <>
                      <Divider theme={theme} />
                      <InfoRow
                        icon="business"
                        label="Diploma College"
                        value={profileData.diplomaCollege || "N/A"}
                        theme={theme}
                      />
                      <Divider theme={theme} />
                      <InfoRow
                        icon="engineering"
                        label="Diploma Branch"
                        value={profileData.diplomaBranch || "N/A"}
                        theme={theme}
                      />
                      <Divider theme={theme} />
                      <InfoRow
                        icon="warning"
                        label="Diploma Backlogs"
                        value={profileData.diplomaBacklogs || "N/A"}
                        theme={theme}
                      />
                    </>
                  )}
                </InfoCard>

                {/* ========== ACADEMIC PERFORMANCE ========== */}
                <SectionHeader
                  title="Academic Performance"
                  icon="trending-up"
                  theme={theme}
                />
                <InfoCard theme={theme}>
                  <View style={{ paddingVertical: 10 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <MaterialIcons
                        name="history"
                        size={15}
                        color={theme.textLight}
                      />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "600",
                          color: theme.textLight,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        History Backlogs
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "500",
                        color: theme.text,
                        marginBottom: 8,
                        marginLeft: 23,
                      }}
                    >
                      {profileData.historyBacklogs || "N/A"}
                    </Text>
                    <View style={{ marginLeft: 23 }}>
                      {profileData.historyBacklogsUpdateRequest?.status &&
                        getStatusBadge(
                          profileData.historyBacklogsUpdateRequest.status,
                        )}
                    </View>
                  </View>

                  <Divider theme={theme} />

                  <View style={{ paddingVertical: 10 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <MaterialIcons
                        name="report-problem"
                        size={15}
                        color={theme.textLight}
                      />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "600",
                          color: theme.textLight,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        Active Backlogs
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "500",
                        color: theme.text,
                        marginBottom: 8,
                        marginLeft: 23,
                      }}
                    >
                      {profileData.activeBacklogs || "N/A"}
                      {profileData.activeBacklogs === "Yes" &&
                        ` (${profileData.activeCount})`}
                    </Text>
                    <View style={{ marginLeft: 23 }}>
                      {profileData.activeBacklogsUpdateRequest?.status &&
                        getStatusBadge(
                          profileData.activeBacklogsUpdateRequest.status,
                        )}
                    </View>
                  </View>
                </InfoCard>

                {/* ========== PLACEMENT INFORMATION ========== */}
                <SectionHeader
                  title="Placement Information"
                  icon="work-outline"
                  theme={theme}
                />
                <InfoCard theme={theme}>
                  <View style={{ paddingVertical: 10 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <MaterialIcons
                        name="work"
                        size={15}
                        color={theme.textLight}
                      />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "600",
                          color: theme.textLight,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        Placement Status
                      </Text>
                    </View>
                    <View style={{ marginLeft: 23 }}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          backgroundColor: profileData.placed
                            ? "#F0FDF4"
                            : theme.background,
                          paddingVertical: 4,
                          paddingHorizontal: 10,
                          borderRadius: 6,
                          alignSelf: "flex-start",
                          gap: 4,
                          borderWidth: 1,
                          borderColor: profileData.placed
                            ? "#BBF7D0"
                            : theme.border,
                        }}
                      >
                        <MaterialIcons
                          name={
                            profileData.placed
                              ? "check-circle"
                              : "radio-button-unchecked"
                          }
                          size={14}
                          color={
                            profileData.placed ? "#16A34A" : theme.textLight
                          }
                        />
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: "600",
                            color: profileData.placed
                              ? "#16A34A"
                              : theme.text,
                          }}
                        >
                          {profileData.placed ? "Placed" : "Not Placed"}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {profileData.placed && (
                    <>
                      <Divider theme={theme} />
                      <InfoRow
                        icon="payments"
                        label="Package (LPA)"
                        value={
                          profileData.lpa ? `₹${profileData.lpa}` : "N/A"
                        }
                        theme={theme}
                        highlight
                      />
                    </>
                  )}
                  <Divider theme={theme} />
                  <InfoRow
                    icon="analytics"
                    label="ATS Score"
                    value={profileData.ats_score || "0"}
                    theme={theme}
                  />
                </InfoCard>

                {/* ========== CAREER INTERESTS ========== */}
                <SectionHeader
                  title="Career Interests"
                  icon="explore"
                  theme={theme}
                />
                <InfoCard theme={theme}>
                  <InfoRow
                    icon="interests"
                    label="Field of Interest"
                    value={profileData.fieldOfInterest || "N/A"}
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="auto-stories"
                    label="Higher Education Interest"
                    value={profileData.higherEducationInterest || "N/A"}
                    theme={theme}
                  />
                </InfoCard>

                {/* ========== CONTACT INFORMATION ========== */}
                <SectionHeader
                  title="Contact Information"
                  icon="phone"
                  theme={theme}
                />
                <InfoCard theme={theme}>
                  <InfoRow
                    icon="chat"
                    label="WhatsApp Number"
                    value={profileData.whatsappNumber || "N/A"}
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="phone-android"
                    label="Alternate Phone"
                    value={profileData.alternatePhoneNumber || "N/A"}
                    theme={theme}
                  />
                  <Divider theme={theme} />
                  <InfoRow
                    icon="supervisor-account"
                    label="Parent Contact Number"
                    value={profileData.parentContactNumber || "N/A"}
                    theme={theme}
                  />
                </InfoCard>

                {/* ========== SKILLS ========== */}
                <SectionHeader
                  title="Skills"
                  icon="build"
                  theme={theme}
                  onEdit={handleOpenSkillsModal}
                  isEditing={showSkillsModal}
                />
                <InfoCard theme={theme}>
                  {profileData.skills && profileData.skills.length > 0 ? (
                    <View
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        gap: 8,
                      }}
                    >
                      {(profileData.skills || []).map((skill, index) => (
                        <View
                          key={index}
                          style={{
                            backgroundColor: `${theme.accent}10`,
                            borderRadius: 8,
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderWidth: 1,
                            borderColor: `${theme.accent}25`,
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <MaterialIcons
                            name="check-circle"
                            size={12}
                            color={theme.accent}
                          />
                          <Text
                            style={{
                              color: theme.text,
                              fontWeight: "500",
                              fontSize: 13,
                            }}
                          >
                            {skill}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <View
                      style={{
                        paddingVertical: 24,
                        alignItems: "center",
                      }}
                    >
                      <MaterialIcons
                        name="construction"
                        size={32}
                        color={theme.border}
                      />
                      <Text
                        style={{
                          color: theme.textLight,
                          textAlign: "center",
                          marginTop: 8,
                          fontSize: 13,
                        }}
                      >
                        No skills added yet
                      </Text>
                      <TouchableOpacity
                        onPress={handleOpenSkillsModal}
                        activeOpacity={0.7}
                        style={{ marginTop: 10 }}
                      >
                        <Text
                          style={{
                            color: theme.accent,
                            fontWeight: "600",
                            fontSize: 13,
                          }}
                        >
                          + Add Skills
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </InfoCard>

                {/* ========== PROFILE UPDATE ========== */}
                <SectionHeader
                  title="Profile Update"
                  icon="sync"
                  theme={theme}
                />
                <InfoCard theme={theme}>
                  <TouchableOpacity
                    onPress={handleProfileUpdate}
                    activeOpacity={0.7}
                    style={{
                      backgroundColor:isDark ? theme.black : theme.accent,
                      paddingVertical: 13,
                      borderRadius: 10,
                      alignItems: "center",
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 8,
                    }}
                  >
                    <MaterialIcons
                      name="sync"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontWeight: "600",
                        fontSize: 14,
                      }}
                    >
                      Update Profile & Semester
                    </Text>
                  </TouchableOpacity>
                </InfoCard>
              </View>
            ) : (
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                  paddingTop: 60,
                }}
              >
                <MaterialIcons
                  name="person-off"
                  size={48}
                  color={theme.border}
                />
                <Text
                  style={{
                    color: theme.textLight,
                    fontSize: 15,
                    marginTop: 12,
                  }}
                >
                  No profile data available
                </Text>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* ===== STEP 1: PROMOTION STATUS MODAL ===== */}
        <Modal
          visible={showProfileUpdateModal}
          transparent
          animationType="slide"
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
          >
            <View
              style={{
                flex: 1,
                backgroundColor: "rgba(0,0,0,0.4)",
                justifyContent: "flex-end",
              }}
            >
              <TouchableOpacity
                style={{ flex: 1 }}
                activeOpacity={1}
                onPress={() => setShowProfileUpdateModal(false)}
              />
              <View
                style={{
                  backgroundColor: theme.card,
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  padding: 24,
                  paddingBottom: 32,
                }}
              >
                {/* Handle bar */}
                <View
                  style={{
                    width: 36,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: theme.border,
                    alignSelf: "center",
                    marginBottom: 20,
                  }}
                />

                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "700",
                    color: theme.text,
                    marginBottom: 4,
                    letterSpacing: 0.2,
                  }}
                >
                  Semester Promotion
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: theme.textLight,
                    marginBottom: 24,
                  }}
                >
                  Current Semester: {profileData?.currentSemester}
                </Text>

                {/* Yes/No Buttons */}
                <View
                  style={{
                    flexDirection: "row",
                    gap: 10,
                    marginBottom: 16,
                  }}
                >
                  <TouchableOpacity
                    onPress={() => setIsPromoted("No")}
                    activeOpacity={0.7}
                    style={{
                      flex: 1,
                      paddingVertical: 14,
                      borderRadius: 10,
backgroundColor:
  isPromoted === "No"
    ? isDark ? theme.black : theme.accent
    : theme.background,
                      borderWidth: 1.5,
                      borderColor:
                        isPromoted === "No" ? theme.accent : theme.border,
                      alignItems: "center",
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <MaterialIcons
                      name="close"
                      size={18}
                      color={
                        isPromoted === "No" ? "#FFFFFF" : theme.text
                      }
                    />
                    <Text
                      style={{
                        color:
                          isPromoted === "No" ? "#FFFFFF" : theme.text,
                        fontWeight: "600",
                        fontSize: 15,
                      }}
                    >
                      No
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setIsPromoted("Yes")}
                    activeOpacity={0.7}
                    style={{
                      flex: 1,
                      paddingVertical: 14,
                      borderRadius: 10,
                      backgroundColor:
                        isPromoted === "Yes"
                          ? theme.accent
                          : theme.background,
                      borderWidth: 1.5,
                      borderColor:
                        isPromoted === "Yes" ? theme.accent : theme.border,
                      alignItems: "center",
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <MaterialIcons
                      name="check"
                      size={18}
                      color={
                        isPromoted === "Yes" ? "#FFFFFF" : theme.text
                      }
                    />
                    <Text
                      style={{
                        color:
                          isPromoted === "Yes" ? "#FFFFFF" : theme.text,
                        fontWeight: "600",
                        fontSize: 15,
                      }}
                    >
                      Yes
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Info Box */}
                <View
                  style={{
                    backgroundColor:
                      isPromoted === "Yes" ? "#F0FDF4" : "#FEF2F2",
                    borderWidth: 1,
                    borderColor:
                      isPromoted === "Yes" ? "#BBF7D0" : "#FECACA",
                    padding: 12,
                    borderRadius: 8,
                    marginBottom: 24,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <MaterialIcons
                    name={isPromoted === "Yes" ? "arrow-upward" : "pause"}
                    size={16}
                    color={isPromoted === "Yes" ? "#16A34A" : "#DC2626"}
                  />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "600",
                      color:
                        isPromoted === "Yes" ? "#16A34A" : "#DC2626",
                      flex: 1,
                    }}
                  >
                    {isPromoted === "Yes"
                      ? `Promoting to Semester ${(profileData?.currentSemester || 0) + 1}`
                      : `Staying in Semester ${profileData?.currentSemester}`}
                  </Text>
                </View>

                {/* Continue Button */}
                <TouchableOpacity
                  onPress={handlePromotionSelection}
                  activeOpacity={0.7}
                  style={{
                    backgroundColor: isDark ? theme.black : theme.accent,
                    paddingVertical: 14,
                    borderRadius: 10,
                    alignItems: "center",
                    marginBottom: 10,
                  }}
                >
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontWeight: "600",
                      fontSize: 15,
                    }}
                  >
                    Continue
                  </Text>
                </TouchableOpacity>

                {/* Cancel Button */}
                <TouchableOpacity
                  onPress={() => setShowProfileUpdateModal(false)}
                  activeOpacity={0.7}
                  style={{
                    paddingVertical: 13,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: theme.border,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: theme.text,
                      fontWeight: "500",
                      fontSize: 15,
                    }}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ===== STEP 2: CGPA & BACKLOG COUNT MODAL ===== */}
        <Modal visible={showDetailsModal} transparent animationType="slide">
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
          >
            <View
              style={{
                flex: 1,
                backgroundColor: "rgba(0,0,0,0.4)",
                justifyContent: "flex-end",
              }}
            >
              <View
                style={{
                  backgroundColor: theme.card,
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  padding: 24,
                  paddingBottom: 32,
                  maxHeight: "85%",
                }}
              >
                {/* Handle bar */}
                <View
                  style={{
                    width: 36,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: theme.border,
                    alignSelf: "center",
                    marginBottom: 20,
                  }}
                />

                <ScrollView showsVerticalScrollIndicator={false}>
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: "700",
                      color: theme.text,
                      marginBottom: 4,
                      letterSpacing: 0.2,
                    }}
                  >
                    Academic Details
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: theme.textLight,
                      marginBottom: 24,
                    }}
                  >
                    Update your CGPA and backlog information
                  </Text>

                  {/* Promotion Status Info */}
                  <View
                    style={{
                      backgroundColor:
                        isPromoted === "Yes" ? "#F0FDF4" : "#FEF2F2",
                      borderWidth: 1,
                      borderColor:
                        isPromoted === "Yes" ? "#BBF7D0" : "#FECACA",
                      padding: 10,
                      borderRadius: 8,
                      marginBottom: 20,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <MaterialIcons
                      name={isPromoted === "Yes" ? "arrow-upward" : "pause"}
                      size={14}
                      color={isPromoted === "Yes" ? "#16A34A" : "#DC2626"}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color:
                          isPromoted === "Yes" ? "#16A34A" : "#DC2626",
                      }}
                    >
                      {isPromoted === "Yes"
                        ? `Promoted to Semester ${(profileData?.currentSemester || 0) + 1}`
                        : `Staying in Semester ${profileData?.currentSemester}`}
                    </Text>
                  </View>

                  {/* CGPA Input */}
                  <View style={{ marginBottom: 18 }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: theme.text,
                        marginBottom: 8,
                        textTransform: "uppercase",
                        letterSpacing: 0.5,
                      }}
                    >
                      New CGPA{" "}
                      <Text style={{ fontSize: 10, color: theme.textLight }}>
                        (including last semester)
                      </Text>
                    </Text>
                    <View
                      style={{
                        borderWidth: 1,
                        borderColor: theme.border,
                        borderRadius: 10,
                        paddingHorizontal: 14,
                        backgroundColor: theme.background,
                        flexDirection: "row",
                        alignItems: "center",
                      }}
                    >
                      <MaterialIcons
                        name="grade"
                        size={18}
                        color={theme.textLight}
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        placeholder="0.00"
                        placeholderTextColor={theme.textLight}
                        value={newCgpa}
                        onChangeText={setNewCgpa}
                        keyboardType="decimal-pad"
                        maxLength={5}
                        style={{
                          flex: 1,
                          color: theme.text,
                          paddingVertical: 12,
                          fontSize: 15,
                          fontWeight: "500",
                        }}
                      />
                      <Text
                        style={{
                          color: theme.textLight,
                          fontWeight: "500",
                          fontSize: 13,
                        }}
                      >
                        / 10
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 11,
                        color: theme.textLight,
                        marginTop: 6,
                        marginLeft: 2,
                      }}
                    >
                      Current: {profileData?.gpa?.toFixed(2) || "N/A"}
                    </Text>
                  </View>

                  {/* Active Backlog Count Input */}
                  <View style={{ marginBottom: 18 }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: theme.text,
                        marginBottom: 8,
                        textTransform: "uppercase",
                        letterSpacing: 0.5,
                      }}
                    >
                      Active Backlog Count
                    </Text>
                    <View
                      style={{
                        borderWidth: 1,
                        borderColor: theme.border,
                        borderRadius: 10,
                        paddingHorizontal: 14,
                        backgroundColor: theme.background,
                        flexDirection: "row",
                        alignItems: "center",
                      }}
                    >
                      <MaterialIcons
                        name="report-problem"
                        size={18}
                        color={theme.textLight}
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        placeholder="0"
                        placeholderTextColor={theme.textLight}
                        value={newActiveBacklogCount}
                        onChangeText={setNewActiveBacklogCount}
                        keyboardType="number-pad"
                        maxLength={2}
                        style={{
                          flex: 1,
                          color: theme.text,
                          paddingVertical: 12,
                          fontSize: 15,
                          fontWeight: "500",
                        }}
                      />
                    </View>
                    <Text
                      style={{
                        fontSize: 11,
                        color: theme.textLight,
                        marginTop: 6,
                        marginLeft: 2,
                      }}
                    >
                      Current: {profileData?.activeCount || 0}
                    </Text>
                  </View>

                  {/* History Backlogs Input */}
                  <View style={{ marginBottom: 20 }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: theme.text,
                        marginBottom: 8,
                        textTransform: "uppercase",
                        letterSpacing: 0.5,
                      }}
                    >
                      History Backlogs
                    </Text>
                    <View
                      style={{
                        borderWidth: 1,
                        borderColor: theme.border,
                        borderRadius: 10,
                        backgroundColor: theme.background,
                        overflow: "hidden",
                      }}
                    >
                      <Picker
                        selectedValue={newHistoryBacklogs}
                        onValueChange={setNewHistoryBacklogs}
                        style={{ color: theme.text }}
                      >
                        <Picker.Item label="Yes" value="Yes" />
                        <Picker.Item label="No" value="No" />
                      </Picker>
                    </View>
                    <Text
                      style={{
                        fontSize: 11,
                        color: theme.textLight,
                        marginTop: 6,
                        marginLeft: 2,
                      }}
                    >
                      Current: {profileData?.historyBacklogs || "N/A"}
                    </Text>
                  </View>

                  {/* Summary Box */}
                  <View
                    style={{
                      backgroundColor: theme.background,
                      borderRadius: 10,
                      padding: 14,
                      marginBottom: 24,
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        marginBottom: 12,
                      }}
                    >
                      <MaterialIcons
                        name="summarize"
                        size={15}
                        color={theme.text}
                      />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color: theme.text,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        Summary
                      </Text>
                    </View>
                    <View style={{ gap: 10 }}>
                      <SummaryRow
                        label="Promotion"
                        value={isPromoted}
                        color={
                          isPromoted === "Yes" ? "#16A34A" : "#DC2626"
                        }
                        theme={theme}
                      />
                      <SummaryRow
                        label="New Semester"
                        value={
                          isPromoted === "Yes"
                            ? String(
                                (profileData?.currentSemester || 0) + 1,
                              )
                            : String(profileData?.currentSemester)
                        }
                        color={theme.accent}
                        theme={theme}
                      />
                      <SummaryRow
                        label="CGPA"
                        value={`${newCgpa || "0.00"} / 10`}
                        color={theme.text}
                        theme={theme}
                      />
                      <SummaryRow
                        label="Active Backlogs"
                        value={newActiveBacklogCount || "0"}
                        color={theme.text}
                        theme={theme}
                      />
                      <SummaryRow
                        label="History Backlogs"
                        value={newHistoryBacklogs || "No"}
                        color={theme.text}
                        theme={theme}
                      />
                    </View>
                  </View>

                  {/* Submit Button */}
                  <TouchableOpacity
                    onPress={submitProfileUpdate}
                    disabled={updatingProfileModal}
                    activeOpacity={0.7}
                    style={{
                      backgroundColor: theme.accent,
                      paddingVertical: 14,
                      borderRadius: 10,
                      alignItems: "center",
                      marginBottom: 10,
                      opacity: updatingProfileModal ? 0.6 : 1,
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 8,
                    }}
                  >
                    {updatingProfileModal ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <MaterialIcons
                        name="check"
                        size={18}
                        color="#FFFFFF"
                      />
                    )}
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontWeight: "600",
                        fontSize: 15,
                      }}
                    >
                      {updatingProfileModal ? "Submitting..." : "Submit"}
                    </Text>
                  </TouchableOpacity>

                  {/* Back Button */}
                  <TouchableOpacity
                    onPress={() => {
                      setShowDetailsModal(false);
                      setShowProfileUpdateModal(true);
                    }}
                    disabled={updatingProfileModal}
                    activeOpacity={0.7}
                    style={{
                      paddingVertical: 13,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: theme.border,
                      alignItems: "center",
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <MaterialIcons
                      name="arrow-back"
                      size={16}
                      color={theme.text}
                    />
                    <Text
                      style={{
                        color: theme.text,
                        fontWeight: "500",
                        fontSize: 15,
                      }}
                    >
                      Back
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ===== IMAGE EDITOR MODAL ===== */}
        <Modal visible={showImageEditor} transparent animationType="slide">
          <View style={{ flex: 1, backgroundColor: "#000" }}>
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              {tempImage && (
                <Image
                  source={{ uri: tempImage }}
                  style={{
                    width: screenWidth * 0.9,
                    height: screenWidth * 0.9,
                    borderRadius: 12,
                    transform: [
                      { rotate: `${rotation}deg` },
                      { scaleX: flip.horizontal ? -1 : 1 },
                      { scaleY: flip.vertical ? -1 : 1 },
                    ],
                  }}
                />
              )}
            </View>

            <View
              style={{
                backgroundColor: theme.card,
                padding: 16,
                paddingBottom: 28,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                {[
                  {
                    onPress: handleRotate,
                    icon: "rotate-left",
                    label: "Rotate",
                  },
                  {
                    onPress: handleFlipH,
                    icon: "flip",
                    label: "Flip H",
                  },
                  {
                    onPress: handleFlipV,
                    icon: "flip",
                    label: "Flip V",
                    rotate: "90deg",
                  },
                ].map((btn, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={btn.onPress}
                    activeOpacity={0.7}
                    style={{
                      backgroundColor: theme.background,
                      paddingVertical: 10,
                      paddingHorizontal: 16,
                      borderRadius: 10,
                      alignItems: "center",
                      flex: 1,
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  >
                    <MaterialIcons
                      name={btn.icon}
                      size={20}
                      color={theme.accent}
                      style={
                        btn.rotate
                          ? { transform: [{ rotate: btn.rotate }] }
                          : {}
                      }
                    />
                    <Text
                      style={{
                        color: theme.text,
                        fontSize: 11,
                        marginTop: 4,
                        fontWeight: "500",
                      }}
                    >
                      {btn.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <TouchableOpacity
                  onPress={handleCancelEditing}
                  activeOpacity={0.7}
                  style={{
                    flex: 1,
                    backgroundColor: theme.background,
                    paddingVertical: 13,
                    borderRadius: 10,
                    alignItems: "center",
                    borderWidth: 1,
                    borderColor: theme.border,
                  }}
                >
                  <Text
                    style={{
                      color: theme.text,
                      fontWeight: "600",
                      fontSize: 15,
                    }}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleDoneEditing}
                  disabled={isUploadingPic}
                  activeOpacity={0.7}
                  style={{
                    flex: 1,
                    backgroundColor: theme.accent,
                    paddingVertical: 13,
                    borderRadius: 10,
                    alignItems: "center",
                    opacity: isUploadingPic ? 0.6 : 1,
                    flexDirection: "row",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  {isUploadingPic ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <MaterialIcons name="check" size={18} color="#FFFFFF" />
                  )}
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontWeight: "600",
                      fontSize: 15,
                    }}
                  >
                    {isUploadingPic ? "Saving..." : "Save"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* ===== SKILLS MODAL ===== */}
        <Modal
          visible={showSkillsModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowSkillsModal(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
          >
            <View
              style={{
                flex: 1,
                backgroundColor: "rgba(0,0,0,0.4)",
                justifyContent: "flex-end",
              }}
            >
              <View
                style={{
                  backgroundColor: theme.card,
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  padding: 20,
                  paddingTop: 24,
                  maxHeight: "92%",
                  minHeight: 300,
                }}
              >
                {/* Handle bar */}
                <View
                  style={{
                    width: 36,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: theme.border,
                    alignSelf: "center",
                    marginBottom: 20,
                  }}
                />

                {/* Header */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 20,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 18,
                        fontWeight: "700",
                        color: theme.text,
                        marginBottom: 4,
                        letterSpacing: 0.2,
                      }}
                    >
                      Select Skills
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        color: theme.textLight,
                      }}
                    >
                      {skills.length} skill{skills.length !== 1 ? "s" : ""}{" "}
                      selected
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setShowSkillsModal(false)}
                    activeOpacity={0.7}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: theme.background,
                      justifyContent: "center",
                      alignItems: "center",
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  >
                    <MaterialIcons
                      name="close"
                      size={20}
                      color={theme.text}
                    />
                  </TouchableOpacity>
                </View>

                {/* Search Bar */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    borderWidth: 1,
                    borderColor: theme.border,
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    marginBottom: 12,
                    backgroundColor: theme.background,
                    height: 44,
                  }}
                >
                  <MaterialIcons
                    name="search"
                    size={20}
                    color={theme.textLight}
                  />
                  <TextInput
                    placeholder="Search skills..."
                    placeholderTextColor={theme.textLight}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    style={{
                      flex: 1,
                      color: theme.text,
                      paddingVertical: 10,
                      paddingHorizontal: 8,
                      fontSize: 14,
                    }}
                  />
                  {searchQuery ? (
                    <TouchableOpacity
                      onPress={() => {
                        setSearchQuery("");
                        setSelectedCategory(null);
                      }}
                    >
                      <MaterialIcons
                        name="cancel"
                        size={18}
                        color={theme.textLight}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* Category Dropdown */}
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: theme.border,
                    borderRadius: 10,
                    backgroundColor: theme.background,
                    marginBottom: 12,
                    overflow: "hidden",
                    height: 48,
                  }}
                >
                  <Picker
                    selectedValue={selectedCategory}
                    onValueChange={setSelectedCategory}
                    style={{ color: theme.text }}
                  >
                    <Picker.Item
                      label="All Categories"
                      value={null}
                      color={theme.textLight}
                    />
                    {getCategories().map((category) => (
                      <Picker.Item
                        key={category}
                        label={category}
                        value={category}
                        color={theme.text}
                      />
                    ))}
                  </Picker>
                </View>

                {/* Skills List */}
                <FlatList
                  data={getFilteredSkills()}
                  keyExtractor={(item, index) => `${item.skill}-${index}`}
                  renderItem={({ item }) => {
                    const isSelected = skills.includes(item.skill);
                    return (
                      <TouchableOpacity
                        onPress={() => {
                          if (isSelected) {
                            removeSkill(item.skill);
                          } else {
                            setSkills([...skills, item.skill]);
                          }
                        }}
                        activeOpacity={0.7}
                        style={{
                          backgroundColor: isSelected
                            ? `${theme.accent}10`
                            : theme.background,
                          borderRadius: 10,
                          paddingHorizontal: 14,
                          paddingVertical: 12,
                          marginBottom: 8,
                          borderWidth: 1,
                          borderColor: isSelected
                            ? `${theme.accent}30`
                            : theme.border,
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{
                              color: theme.text,
                              fontWeight: isSelected ? "600" : "500",
                              fontSize: 14,
                              marginBottom: 2,
                            }}
                          >
                            {item.skill}
                          </Text>
                          <Text
                            style={{
                              color: theme.textLight,
                              fontWeight: "400",
                              fontSize: 11,
                            }}
                          >
                            {item.category}
                          </Text>
                        </View>
                        <View
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 12,
                            backgroundColor: isSelected
                              ? theme.accent
                              : "transparent",
                            borderWidth: isSelected ? 0 : 1.5,
                            borderColor: theme.border,
                            justifyContent: "center",
                            alignItems: "center",
                          }}
                        >
                          {isSelected && (
                            <MaterialIcons
                              name="check"
                              size={14}
                              color="#FFFFFF"
                            />
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  }}
                  scrollEnabled={true}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 80 }}
                  ListEmptyComponent={
                    <View
                      style={{
                        paddingVertical: 40,
                        alignItems: "center",
                      }}
                    >
                      <MaterialIcons
                        name="search-off"
                        size={40}
                        color={theme.border}
                      />
                      <Text
                        style={{
                          color: theme.textLight,
                          textAlign: "center",
                          fontSize: 13,
                          fontWeight: "500",
                          marginTop: 10,
                        }}
                      >
                        No skills found
                      </Text>
                    </View>
                  }
                />

                {/* Fixed Footer */}
                <View
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: theme.card,
                    borderTopWidth: 1,
                    borderTopColor: theme.border,
                    padding: 16,
                    flexDirection: "row",
                    gap: 10,
                  }}
                >
                  <TouchableOpacity
                    onPress={() => {
                      setShowSkillsModal(false);
                      setSkills(profileData.skills || []);
                      setSearchQuery("");
                      setSelectedCategory(null);
                    }}
                    activeOpacity={0.7}
                    style={{
                      flex: 1,
                      paddingVertical: 13,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: theme.border,
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        color: theme.text,
                        fontWeight: "500",
                        fontSize: 14,
                      }}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={updateSkills}
                    disabled={
                      updatingSkills ||
                      JSON.stringify(skills) ===
                        JSON.stringify(profileData.skills || [])
                    }
                    activeOpacity={0.7}
                    style={{
                      flex: 1,
 backgroundColor:
  JSON.stringify(skills) ===
  JSON.stringify(profileData.skills || [])
    ? theme.border
    : isDark ? theme.black : theme.accent,
                      paddingVertical: 13,
                      borderRadius: 10,
                      alignItems: "center",
                      opacity:
                        updatingSkills ||
                        JSON.stringify(skills) ===
                          JSON.stringify(profileData.skills || [])
                          ? 0.5
                          : 1,
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    {updatingSkills && (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    )}
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontWeight: "600",
                        fontSize: 14,
                      }}
                    >
                      {updatingSkills
                        ? "Saving..."
                        : `Save (${skills.length})`}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </SafeScreen>
  );
}

// ========== REUSABLE COMPONENTS ==========

const SectionHeader = ({ title, icon, theme, onEdit, isEditing }) => (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 20,
      marginBottom: 10,
    }}
  >
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 7,
          backgroundColor: `${"#3B82F6"}10`,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <MaterialIcons name={icon || "info"} size={15} color={"#3B82F6"} />
      </View>
      <Text
        style={{
          fontSize: 14,
          fontWeight: "700",
          color: theme.text,
          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        {title}
      </Text>
    </View>
    {onEdit && (
      <TouchableOpacity
        onPress={onEdit}
        activeOpacity={0.7}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingVertical: 4,
          paddingHorizontal: 8,
        }}
      >
        <MaterialIcons
          name={isEditing ? "check" : "edit"}
          size={14}
          color={theme.accent}
        />
        <Text
          style={{
            color: theme.accent,
            fontWeight: "600",
            fontSize: 12,
          }}
        >
          {isEditing ? "Done" : "Edit"}
        </Text>
      </TouchableOpacity>
    )}
  </View>
);

const InfoCard = ({ children, theme }) => (
  <View
    style={{
      backgroundColor: theme.card,
      borderRadius: 14,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.border,
    }}
  >
    {children}
  </View>
);

const InfoRow = ({ icon, label, value, theme, highlight }) => (
  <View
    style={{
      paddingVertical: 10,
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
    }}
  >
    {icon && (
      <MaterialIcons
        name={icon}
        size={15}
        color={theme.textLight}
        style={{ marginTop: 1 }}
      />
    )}
    <View style={{ flex: 1 }}>
      <Text
        style={{
          fontSize: 11,
          color: theme.textLight,
          textTransform: "uppercase",
          letterSpacing: 0.5,
          fontWeight: "600",
          marginBottom: 3,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontSize: 15,
          color: highlight ? theme.accent : theme.text,
          fontWeight: highlight ? "600" : "500",
        }}
      >
        {value}
      </Text>
    </View>
  </View>
);

const Divider = ({ theme }) => (
  <View
    style={{
      height: 1,
      backgroundColor: theme.border,
      marginVertical: 0,
      marginLeft: 23,
    }}
  />
);

const SummaryRow = ({ label, value, color, theme }) => (
  <View
    style={{
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    }}
  >
    <Text style={{ color: theme.textLight, fontSize: 12 }}>{label}</Text>
    <Text style={{ color: color, fontWeight: "700", fontSize: 12 }}>
      {value}
    </Text>
  </View>
);