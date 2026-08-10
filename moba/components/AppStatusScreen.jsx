import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import SafeScreen from "./SafeScreen";
import { useTheme } from "../context/ThemeContext";

const AppStatusScreen = ({
  status = "SERVER_DOWN",
  onRetry,
  loading = false,
}) => {
  const { theme } = useTheme();

  const getStatusContent = () => {
    switch (status) {
      case "SERVER_DOWN":
        return {
          title: "Service Unavailable",
          message:
            "We are unable to connect to the server at the moment. This may be due to maintenance or temporary downtime.",
          action:
            "Please try again in a few moments. If the issue persists, contact your administrator.",
    
        };

      case "TIMEOUT":
        return {
          title: "Request Timed Out",
          message: "The server is taking longer than expected to respond.",
          action: "Check your internet connection and try again.",
 
        };

      case "UNAUTHORIZED":
        return {
          title: "Session Expired",
          message: "Your session is no longer valid or has expired.",
          action: "Please log in again to continue.",

        };

      case "FORBIDDEN":
        return {
          title: "Access Denied",
          message: "You do not have permission to access this resource.",
          action: "Contact your administrator if you believe this is incorrect.",

        };

      case "NOT_FOUND":
        return {
          title: "Resource Not Found",
          message: "The requested data could not be found.",
          action: "Please refresh or navigate back.",
      
        };

      case "SERVER_ERROR":
        return {
          title: "Internal Server Error",
          message: "An unexpected error occurred on the server.",
          action: "Our team has been notified. Please try again later.",
 
        };

      case "OFFLINE":
        return {
          title: "No Internet Connection",
          message: "Your device appears to be offline.",
          action: "Reconnect to the internet and try again.",
 
        };

      default:
        return {
          title: "Something Went Wrong",
          message: "An unexpected error occurred.",
          action: "Please try again.",
      
        };
    }
  };

  const content = getStatusContent();

  return (
    <SafeScreen>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 24,
          backgroundColor: theme.background,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 380,
            backgroundColor: theme.card,
            padding: 24,
            borderRadius: 20,
            shadowColor: theme.shadow || "#000000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.25,
            shadowRadius: 12,
            elevation: 8,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          {/* Icon */}
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: theme.backgroundColor || theme.background,
              justifyContent: "center",
              alignItems: "center",
              marginHorizontal: "auto",
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: 32 }}>{content.icon}</Text>
          </View>

          {/* Title */}
          <Text
            style={{
              fontSize: 18,
              fontWeight: "700",
              color: theme.text,
              marginBottom: 12,
              textAlign: "center",
              lineHeight: 24,
            }}
          >
            {content.title}
          </Text>

          {/* Message */}
          <Text
            style={{
              fontSize: 14,
              color: theme.textLight,
              textAlign: "center",
              marginBottom: 12,
              lineHeight: 20,
            }}
          >
            {content.message}
          </Text>

          {/* Action Text */}
          <Text
            style={{
              fontSize: 13,
              color: theme.textLight,
              textAlign: "center",
              marginBottom: 20,
              lineHeight: 19,
              fontWeight: "500",
            }}
          >
            {content.action}
          </Text>

          {/* Retry Button */}
          {onRetry && (
            <TouchableOpacity
              onPress={onRetry}
              disabled={loading}
              style={{
                width: "100%",
                paddingVertical: 12,
                paddingHorizontal: 24,
                borderRadius: 10,
                backgroundColor: theme.primary || "#3B82F6",
                justifyContent: "center",
                alignItems: "center",
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontWeight: "600",
                    fontSize: 14,
                  }}
                >
                  Try Again
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeScreen>
  );
};

export default AppStatusScreen;