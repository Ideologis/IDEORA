import { ScrollView, StyleSheet } from "react-native";

import HeroSection from "@/components/HeroSection";
import React from "react";

export default function index() {
  return (
    <ScrollView style={styles.container}>
      <HeroSection />
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1E1E1E",
  },
});
