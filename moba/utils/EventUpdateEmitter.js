import { DeviceEventEmitter } from "react-native";

export const EventUpdateEmitter = {
  // Emit when profile is updated
  emitProfileUpdate: (updatedData) => {
    DeviceEventEmitter.emit("profileUpdated", updatedData);
  },

  // Listen to profile updates
  onProfileUpdate: (callback) => {
    return DeviceEventEmitter.addListener("profileUpdated", callback);
  },

  // Emit when plan changes
  emitPlanChange: (newPlan) => {
    DeviceEventEmitter.emit("planChanged", newPlan);
  },

  // Listen to plan changes
  onPlanChange: (callback) => {
    return DeviceEventEmitter.addListener("planChanged", callback);
  },

  // Emit when avatar changes
  emitAvatarChange: (newAvatarUrl) => {
    DeviceEventEmitter.emit("avatarChanged", newAvatarUrl);
  },

  // Listen to avatar changes
  onAvatarChange: (callback) => {
    return DeviceEventEmitter.addListener("avatarChanged", callback);
  },
};