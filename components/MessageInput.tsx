import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useRef, useState } from "react";

import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Dummy onSendMessage implementation, to be replaced by actual parent callback or hook
// In practice you would likely pass this as a prop or use a global state/store
interface MessageInputProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
}

const MessageInput = ({ onSendMessage, disabled }: MessageInputProps) => {
  const [message, setMessage] = useState("");

  const { isRecording, isAvailable, startRecording, stopRecording } =
    useVoiceRecording({
      onTranscript: (transcript) => {
        setMessage(transcript);
      },
    });
  const pressIn = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 2, useNativeDriver: true }).start();

  const pressOut = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 1, useNativeDriver: true }).start();

  const handleVoiceToggle = async () => {
    if (isRecording) {
      stopRecording();
      // Insert native recording stop logic here
    } else {
      await startRecording();
      // Insert native recording start logic here
    }
  };

  const micScale = useRef(new Animated.Value(1)).current;
  const sendScale = useRef(new Animated.Value(1)).current;

  const sendActive = Boolean(message.trim().length);
  const handleSend = () => {
    if (message.trim() && !disabled) {
      onSendMessage(message.trim());
      setMessage("");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.IconButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={40} color="#00B8D4" />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <Text style={styles.textTitle}>IDEORA</Text>
        </View>
      </View>

      {/* Input bar at the bottom */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <View style={styles.inputContainer}>
          <View style={styles.inputBar}>
            {/* User tap mic  */}
            <Pressable
              onPressIn={() => pressIn(micScale)}
              onPressOut={() => pressOut(micScale)}
              onPress={handleVoiceToggle}
              disabled={!isAvailable && !isRecording}
            >
              <Animated.View
                style={[
                  styles.micButton,
                  isRecording && styles.voiceRecording,
                  !isAvailable && !isRecording && styles.micButtonDisabled,
                  { transform: [{ scale: micScale }] },
                ]}
              >
                <Ionicons
                  name={isRecording ? "stop" : "mic-outline"}
                  size={20}
                  color={
                    !isAvailable && !isRecording
                      ? "#4A4A4A"
                      : isRecording
                      ? "#FF3B30"
                      : "#8E8E93"
                  }
                  accessibilityLabel={
                    !isAvailable
                      ? "Voice recording unavailable (requires development build)"
                      : isRecording
                      ? "Stop voice recording"
                      : "Start voice recording"
                  }
                />
              </Animated.View>
            </Pressable>
            {/* User typing  */}
            <TextInput
              style={styles.textInput}
              placeholder="Type something.."
              placeholderTextColor="#A0A0A0"
              textAlignVertical="center"
              value={message}
              onChangeText={setMessage}
              multiline
            />
            {/* Send button (right) */}
            <Pressable
              onPressIn={() => pressIn(sendScale)}
              onPressOut={() => pressOut(sendScale)}
              onPress={handleSend}
              disabled={!sendActive || disabled}
              accessibilityLabel={
                sendActive && !disabled ? "Send message" : "Send disabled"
              }
            >
              <Animated.View
                style={[
                  styles.sendButton,
                  sendActive
                    ? styles.sendButtonActive
                    : styles.sendButtonInactive,
                  sendActive && styles.sendButtonGlow,
                  { transform: [{ scale: sendScale }] },
                ]}
              >
                <Ionicons name="paper-plane" size={20} color="#FFFFFF" />
              </Animated.View>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    backgroundColor: "#1A1F24",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderColor: "#6DFFEE",
    borderWidth: 1,
    backgroundColor: "rgba(255, 255, 255, 0.10)",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    // minWidth: 180,
    justifyContent: "center",
  },
  textTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "hsla(0, 0.00%, 100.00%, 0.25)",
    letterSpacing: 0.3,
  },
  IconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255)",
    justifyContent: "center",
    alignItems: "center",
    // Note: backdropFilter is not supported on React Native, so removing for safety.
  },
  keyboardView: {
    flex: 1,
    justifyContent: "flex-end",
    marginBottom: 40,
  },
  inputContainer: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 30 : 20,
    paddingTop: 10,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2D373D",
    borderRadius: 30,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 50,
    gap: 8,
  },
  micButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  micButtonDisabled: {
    opacity: 0.5,
  },
  textInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
    maxHeight: 100,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#20C997",
    justifyContent: "center",
    alignItems: "center",
  },
  voiceRecording: {
    backgroundColor: "#0F0F0F",
    borderColor: "#FF3B30",
    // a faint pulsing effect could be added later with Animated.loop
  },
  sendButtonInactive: {
    backgroundColor: "#141414",
    borderWidth: 1,
    borderColor: "#2C2C2E",
  },
  sendButtonActive: {
    backgroundColor: "rgba(32, 201, 151, 1)",
    borderWidth: 1,
    borderColor: "rgba(32, 201, 151, 1)",
  },
  sendButtonGlow: {
    // Glow effect when active (iOS shadow + Android elevation)
    shadowColor: "rgba(32, 201, 151, 1)",
    shadowOpacity: 0.9,
    shadowRadius: 12,
    elevation: 6,
  },
});
export default MessageInput;
