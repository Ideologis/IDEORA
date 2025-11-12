import ChatMessage, { Message } from "@/components/ChatMessage";
import MessageInput from "@/components/MessageInput";
import { ParsedReminder, useReminderParser } from "@/hooks/useReminderParser";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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
  const { parseReminder, isParsing, formatReminderTime, isReminderValid } =
    useReminderParser();

  // Handler to add new user message
  const handleSendMessage = async (messageText: string) => {
    if (!messageText.trim()) return;

    // Add user message
    const newMessage: Message = {
      id: Date.now().toString(),
      content: messageText,
      role: "user",
      timestamp: new Date(),
      status: "sent",
    };
    setMessage((prevMessages) => [...prevMessages, newMessage]);
    setIsProcessing(true);

    try {
      await parseReminder(messageText, {
        onClarificationNeeded: (clarificationMessage: string) => {
          // Add bot message asking for clarification
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            content: clarificationMessage,
            role: "assistant",
            timestamp: new Date(),
            status: "sent",
          };
          setMessage((prevMessages) => [...prevMessages, botMessage]);
        },
        onSuccess: (reminder: ParsedReminder) => {
          // Validate the reminder is in the future
          if (!isReminderValid(reminder.datetime)) {
            const errorMessage: Message = {
              id: (Date.now() + 1).toString(),
              content:
                "⚠️ That time is in the past. Please provide a future date and time.",
              role: "assistant",
              timestamp: new Date(),
              status: "sent",
            };
            setMessage((prevMessages) => [...prevMessages, errorMessage]);
            return;
          }
          // Create confirmation message
          const formattedTime = formatReminderTime(reminder.datetime);
          const confirmationMessage: Message = {
            id: (Date.now() + 1).toString(),
            content: `✅ Reminder created!\n\nTask: ${reminder.task}\nTime: ${formattedTime}\n\nI'll remind you when the time comes.`,
            role: "assistant",
            timestamp: new Date(),
            status: "sent",
          };
          setMessage((prev) => [...prev, confirmationMessage]);

          // TODO: Save the reminder to your database/storage
          console.log("Reminder to save:", reminder);
        },
        onError: (error) => {
          const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            content: `❌ Sorry, I couldn't understand that reminder. Error: ${error}`,
            role: "assistant",
            timestamp: new Date(),
            status: "sent",
          };
          setMessage((prev) => [...prev, errorMessage]);
        },
      });
    } catch (error) {
      console.error("Error processing message:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "Sorry, something went wrong. Please try again.",
        role: "assistant",
        timestamp: new Date(),
        status: "failed",
      };
      setMessage((prev) => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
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

            {/* Processing indicator */}
            {(isProcessing || isParsing) && (
              <View style={styles.processingContainer}>
                <ActivityIndicator size="small" color="#6166EB" />
                <Text style={styles.processingText}>
                  {isParsing ? "Parsing reminder..." : "Processing..."}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
        <MessageInput
          onSendMessage={handleSendMessage}
          disabled={isProcessing || isParsing}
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
  processingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 8,
  },
  processingText: {
    fontSize: 14,
    color: "#6166EB",
    fontWeight: "500",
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
