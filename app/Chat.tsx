import ChatMessage, { Message } from "@/components/ChatMessage";
import MessageInput from "@/components/MessageInput";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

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
      colors={["#00D4AA", "#003D44"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ flex: 1 }}
    >
      {/* Messages Display Area */}
      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => {
          // Auto-scroll when content size changes
          scrollRef.current?.scrollToEnd({ animated: true });
        }}
      >
        <View style={styles.messagesContainer}>
          {messages.map((message, index) => (
            <ChatMessage key={message.id} message={message} index={index} />
          ))}
        </View>
      </ScrollView>
      <MessageInput onSendMessage={handleSendMessage} disabled={isProcessing} />
    </LinearGradient>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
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
