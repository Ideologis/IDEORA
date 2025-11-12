import { API_ENDPOINTS, SUPABASE_ANON_KEY } from "@/config/api";
import { useState } from "react";
import { Alert } from "react-native";

export interface ParsedReminder {
  task: string;
  datetime: string;
  needsClarification?: boolean;
  clarificationMessage?: string;
  confidence?: "high" | "medium" | "low";
}

interface ReminderParserResult {
  success: boolean;
  reminder?: ParsedReminder;
  originalText?: string;
  error?: string;
  details?: string;
}

export const useReminderParser = () => {
  const [isParsing, setIsParsing] = useState(false);
  const [lastResult, setLastResult] = useState<ReminderParserResult | null>(
    null
  );

  const parseReminder = async (
    text: string,
    options?: {
      timezone?: string;
      onClarificationNeeded?: (message: string) => void;
      onSuccess?: (reminder: ParsedReminder) => void;
      onError?: (error: string) => void;
    }
  ): Promise<ParsedReminder | null> => {
    if (!text || !text.trim()) {
      Alert.alert("Error", "Please provide reminder text");
      return null;
    }

    setIsParsing(true);

    try {
      // Get user's timezone (fallback to device timezone)
      const timezone =
        options?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

      // Validate that we have the required configuration
      if (!SUPABASE_ANON_KEY) {
        const errorMsg = "Supabase anon key is not configured. Please set EXPO_PUBLIC_SUPABASE_ANON_KEY in your .env file.";
        console.error("Reminder parsing error:", errorMsg);
        Alert.alert("Configuration Error", errorMsg);
        throw new Error(errorMsg);
      }

      // Call backend API
      const response = await fetch(API_ENDPOINTS.PARSE_REMINDER, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          text: text.trim(),
          currentTimezone: timezone,
        }),
      });

      if (!response.ok) {
        // Try to get error details from response
        let errorData: any = {};
        try {
          errorData = await response.json();
        } catch {
          // If JSON parsing fails, use status text
          errorData = { error: response.statusText, code: response.status };
        }

        // Log detailed error information for debugging
        console.error("Reminder parsing API error:", {
          status: response.status,
          statusText: response.statusText,
          errorData,
          url: API_ENDPOINTS.PARSE_REMINDER,
          hasAnonKey: !!SUPABASE_ANON_KEY,
          anonKeyLength: SUPABASE_ANON_KEY?.length || 0,
          anonKeyPrefix: SUPABASE_ANON_KEY?.substring(0, 20) || "none",
        });

        // Provide user-friendly error messages
        if (response.status === 401) {
          const errorMsg = errorData.message || errorData.error || "Authentication failed. Please check your Supabase anon key configuration.";
          throw new Error(`HTTP 401: ${errorMsg}`);
        }

        throw new Error(errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const result: ReminderParserResult = await response.json();
      setLastResult(result);
      if (!result.success || !result.reminder) {
        const errorMsg = result.error || "Failed to parse reminders";
        options?.onError?.(errorMsg);
        Alert.alert("Parsing Error", errorMsg);
        return null;
      }

      const { reminder } = result;

      // Handle clarification needed
      if (reminder.needsClarification) {
        const message =
          reminder.clarificationMessage || "Please provide more details";
        options?.onClarificationNeeded?.(message);
        Alert.alert("Clarification Needed", message);
        return null;
      }

      // Success callback
      options?.onSuccess?.(reminder);

      return reminder;
    } catch (error: any) {
      // Check if it's a network error
      const isNetworkError =
        error.message?.includes("Network request failed") ||
        error.message?.includes("fetch failed") ||
        error.message?.includes("Failed to connect") ||
        error.name === "TypeError";

      let errorMsg: string;
      if (isNetworkError) {
        errorMsg = `Cannot connect to backend server at ${API_ENDPOINTS.PARSE_REMINDER}. Make sure the server is running and the API URL is correct.`;
        console.error("Reminder parsing error - Network request failed:", {
          error: error.message,
          url: API_ENDPOINTS.PARSE_REMINDER,
          apiBaseUrl:
            process.env.EXPO_PUBLIC_API_URL ||
            "http://localhost:3000 (default)",
          hint: "On mobile devices, use your computer's IP address instead of localhost",
        });
      } else {
        errorMsg = error.message || "Failed to parse reminder";
        console.error("Reminder parsing error:", error);
      }

      setLastResult({
        success: false,
        originalText: text,
        error: errorMsg,
      });
      options?.onError?.(errorMsg);
      Alert.alert("Error", errorMsg);
      return null;
    } finally {
      setIsParsing(false);
    }
  };
  /**
   * Format the parsed datetime for display
   */
  const formatReminderTime = (datetime: string): string => {
    if (datetime === "unknown") {
  return "Time not specified—please clarify";
}
    try {
      const date = new Date(datetime);
      if (isNaN(date.getTime())) {
      return `Invalid time: ${datetime}`; // Guard against malformed ISO
    }
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Check if it's today
      if (date.toDateString() === now.toDateString()) {
        return `Today at ${date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`;
      }

      // Check if it's tomorrow
      if (date.toDateString() === tomorrow.toDateString()) {
        return `Tomorrow at ${date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`;
      }

      // Otherwise show full date
      return date.toLocaleString([], {
       month: "short",
      day: "numeric",
      year: "numeric", // Added for clarity beyond short month/day
      hour: "2-digit",
      minute: "2-digit",
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
    } catch {
      return datetime;
    }
  };

  /**
   * Validate that a parsed reminder is in the future
   */
  const isReminderValid = (datetime: string): boolean => {
    try {
      const reminderDate = new Date(datetime);
      if (isNaN(reminderDate.getTime())) {
      return false; // Invalid date
    }
      const now = new Date();
      return reminderDate > now;
    } catch {
      return false;
    }
  };
  return {
    parseReminder,
    isParsing,
    lastResult,
    formatReminderTime,
    isReminderValid,
  };
};
