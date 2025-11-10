import ChatMessage, { Message } from "@/components/ChatMessage";
import MessageInput from "@/components/MessageInput";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function ChatScreenRoute() {
  const [messages, setMessage] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const scrollRef = useRef<ScrollView>(null);

  // Handler to add new user message
  const handleSendMessage = (messageText: string) => {
    if (!messageText.trim()) return;
    const newMessage: Message = {
      id: Date.now().toString(),
      content: messageText,
      role: "user",
      timestamp: new Date(),
      status: "sent",
    };
    setMessage((prevMessages) => [...prevMessages, newMessage]);
    setIsProcessing(true);
    // TODO: Add API call to send message and get assistant response
    // For now, reset processing state immediately since no API call is implemented
    setIsProcessing(false);
  };

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  return (
    <LinearGradient
      colors={["#E6F0F4", "#F5F6FA"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ flex: 1 }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        {/* Messages Display Area */}
        <ScrollView
          ref={scrollRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            // Auto-scroll when content size changes
            scrollRef.current?.scrollToEnd({ animated: true });
          }}
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.IconButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={40} color="#00000" />
            </TouchableOpacity>
            <View style={styles.titleContainer}>
              <Text style={styles.textTitle}>IDEORA</Text>
            </View>
          </View>
          <View style={styles.messagesContainer}>
            {messages.map((message, index) => (
              <ChatMessage key={message.id} message={message} index={index} />
            ))}
          </View>
        </ScrollView>
        <MessageInput
          onSendMessage={handleSendMessage}
          disabled={isProcessing}
        />
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  IconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(97, 102, 235, 1)",
    justifyContent: "center",
    alignItems: "center",
    // Note: backdropFilter is not supported on React Native, so removing for safety.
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
    color: "rgba(97,102,235,1)",
    letterSpacing: 0.3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 120, // Space for header in MessageInput
    paddingBottom: 20,
  },
  messagesContainer: {
    flex: 1,
    justifyContent: "flex-end", // Push messages to bottom initially
  },
});
