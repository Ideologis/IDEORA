import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const HeroSection = () => {
  return (
    <View style={style.container}>
      <View style={style.header}>
        <View style={style.LogoContainer}>
          <View style={style.logo}>
            <Text style={style.logoText}>⏰</Text>
          </View>
          <Text style={style.logoText}>AI IDEORA</Text>
          <View />
        </View>
        <TouchableOpacity>
          <Text style={style.ctaButton}>Get Started 👑</Text>
        </TouchableOpacity>
      </View>
      <View style={style.heroContainer}>
        <LinearGradient
          colors={["#00D4AA", "#00B8D4", "#0099CC"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={style.heroContent}
        >
          <Text style={style.badge}>AI Assistant</Text>
          <Text style={style.heroTitle}>
            What Can I Do For {"\n"}You Today ?
          </Text>
          <TouchableOpacity
            style={style.chatButton}
            onPress={() => router.push("/Chat")}
          >
            <Text style={style.chatButtonText}>Chat Ideora</Text>
            <Text style={style.arrow}>&gt;</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </View>
  );
};
const style = StyleSheet.create({
  container: {
    backgroundColor: "#1E1E1E",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 40,
  },
  LogoContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logo: {
    width: 40,
    fontSize: 24,
    height: 40,
    backgroundColor: "#333333",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  ctaButton: {
    backgroundColor: "rgba(255, 255, 255, 0.10)",
    borderWidth: 1,
    borderColor: "#6DFFEE",
    color: "#6DFFEE",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 100,
    alignItems: "center",
  },
  heroContainer: {
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: "#00D4AA",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  heroContent: {
    borderRadius: 24,
    overflow: "hidden",
    padding: 24,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
    lineHeight: 30,
    marginBottom: 24,
  },
  chatButton: {
    flexDirection: "row",
    gap: 15,
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 100,
    alignSelf: "flex-start",
    minWidth: 180,
  },
  chatButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
  },
  arrow: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000000",
  },
});

export default HeroSection;
