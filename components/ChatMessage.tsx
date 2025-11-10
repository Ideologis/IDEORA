import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  status?: "sending" | "sent" | "failed";
};

interface ChatMessageProps {
  message: Message;
  index?: number;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, index = 0 }) => {
  const isUser = message.role === "user";
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      delay: index * 100,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim, index]);

  return (
    <Animated.View
      style={[
        styles.messageContainer,
        {
          justifyContent: isUser ? "flex-end" : "flex-start",
          opacity: fadeAnim,
        },
      ]}
    >
      <View
        style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.botBubble,
          isUser
            ? { borderBottomRightRadius: 6 }
            : { borderBottomLeftRadius: 6 },
        ]}
      >
        <Text style={styles.text}>{message.content}</Text>
        <Text style={styles.time}>
          {message.timestamp.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    flexDirection: "row",
    width: "100%",
    marginBottom: 10,
  },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  userBubble: {
    backgroundColor: "rgba(97,102,235,1)",
  },
  botBubble: {
    backgroundColor: "#1E1E1E",
  },
  text: {
    fontSize: 15,
    color: "#FFFFFF",
    lineHeight: 20,
  },
  time: {
    fontSize: 11,
    color: "#B0B0B0",
    marginTop: 4,
    alignSelf: "flex-end",
  },
});

export default ChatMessage;
