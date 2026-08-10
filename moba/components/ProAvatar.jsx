import React from "react";
import { View, Image, Text } from "react-native";

export default function ProAvatar({
  uri,
  size = 50,
  color = "#F5C542", // PREMIUM GOLD DEFAULT
  initial = "",
}) {
  return (
    <View
      style={{
        width: size + 10,
        height: size + 10,
        borderRadius: (size + 10) / 2,
        borderWidth: 3,
        borderColor: color,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "white",
      }}
    >
      {/* Avatar */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#fff",
        }}
      >
        {uri ? (
          <Image
            source={{ uri }}
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
            }}
          />
        ) : (
          <Text
            style={{
              fontSize: size / 2.5,
              fontWeight: "700",
              color: "#111",
            }}
          >
            {initial}
          </Text>
        )}
      </View>
    </View>
  );
}
