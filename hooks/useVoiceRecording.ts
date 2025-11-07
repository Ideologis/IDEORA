import { API_ENDPOINTS } from "@/config/api";
import { Audio } from "expo-av";
// import * as FileSystem from "expo-file-system";
import { useEffect, useState } from "react";
import { Alert, Platform } from "react-native";

interface UseVoiceRecordingProps {
  onTranscript: (transcript: string) => void;
}

// Web Speech API interface for TypeScript
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
  onstart: () => void;
}

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }
}

export const useVoiceRecording = ({ onTranscript }: UseVoiceRecordingProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isAvailable, setIsAvailable] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [speechRecognition, setSpeechRecognition] =
    useState<SpeechRecognition | null>(null);

  useEffect(() => {
    // Check if speech recognition is available
    const checkAvailability = async () => {
      if (Platform.OS === "web") {
        // Check for Web Speech API support
        const SpeechRecognition =
          window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
          setIsAvailable(true);
        } else {
          setIsAvailable(false);
          console.warn("Web Speech API is not supported in this browser");
        }
      } else {
        // For native platforms, we'll use expo-av for recording
        // Note: Actual speech-to-text conversion would require a backend service
        // For now, we'll enable recording capability
        try {
          await Audio.requestPermissionsAsync();
          setIsAvailable(true);
        } catch (error) {
          console.error("Audio permissions error:", error);
          setIsAvailable(false);
        }
      }
    };

    checkAvailability();

    // Cleanup on unmount
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync().catch(console.error);
      }
      if (speechRecognition) {
        speechRecognition.abort();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startRecording = async () => {
    try {
      if (Platform.OS === "web") {
        // Use Web Speech API on web
        const SpeechRecognition =
          window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
          throw new Error("Speech recognition is not available");
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = "en-US";

        recognition.onstart = () => {
          setIsRecording(true);
        };

        recognition.onresult = (event: SpeechRecognitionEvent) => {
          const transcript = event.results[event.resultIndex][0].transcript;
          if (transcript.trim()) {
            onTranscript(transcript);
          }
        };

        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          console.error("Speech recognition error:", event.error);
          setIsRecording(false);

          if (event.error !== "no-speech" && event.error !== "aborted") {
            Alert.alert("Error", "Failed to recognize speech");
          }
        };

        recognition.onend = () => {
          setIsRecording(false);
        };

        setSpeechRecognition(recognition);
        recognition.start();
      } else {
        // Use expo-av for native platforms
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });

        const { recording: newRecording } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY
        );

        setRecording(newRecording);
        setIsRecording(true);

        // Audio recording started successfully
        // Transcription will happen when stopRecording is called
      }
    } catch (error: any) {
      console.error("Error starting voice recording:", error);
      Alert.alert("Error", "Failed to start voice recording");
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (audioUri: string): Promise<string> => {
    try {
      // Read the audio file
      const fileInfo = await FileSystem.getInfoAsync(audioUri);
      if (!fileInfo.exists) {
        throw new Error("Audio file not found");
      }

      // Create FormData to send the audio file
      const formData = new FormData();

      // Get file name and type from URI
      const filename = audioUri.split("/").pop() || "recording.m4a";
      const fileType = Platform.OS === "ios" ? "audio/m4a" : "audio/mp4";

      // For React Native, we need to append the file with proper format
      formData.append("audio", {
        uri: audioUri,
        name: filename,
        type: fileType,
      } as any);

      // Send to backend for transcription
      // Note: Don't set Content-Type header - let the browser/RN set it with boundary
      const response = await fetch(API_ENDPOINTS.TRANSCRIBE, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `Transcription failed: ${response.statusText}`
        );
      }

      const data = await response.json();
      return data.transcript || "";
    } catch (error: any) {
      console.error("Transcription error:", error);
      throw error;
    }
  };

  const stopRecording = async () => {
    try {
      if (Platform.OS === "web") {
        if (speechRecognition) {
          speechRecognition.stop();
          setSpeechRecognition(null);
        }
      } else {
        if (recording) {
          await recording.stopAndUnloadAsync();
          const uri = recording.getURI();
          setRecording(null);

          if (uri) {
            try {
              // Send audio to backend for transcription
              const transcript = await transcribeAudio(uri);

              if (transcript.trim()) {
                onTranscript(transcript);
              } else {
                Alert.alert("No speech detected", "Please try speaking again.");
              }
            } catch (error: any) {
              console.error("Transcription error:", error);
              Alert.alert(
                "Transcription Error",
                error.message ||
                  "Failed to transcribe audio. Please check your backend server is running and the API URL is correct in config/api.ts"
              );
            }
          }
        }
      }
      setIsRecording(false);
    } catch (error) {
      console.error("Error stopping voice recording:", error);
      setIsRecording(false);
    }
  };

  return {
    isRecording,
    isAvailable,
    startRecording,
    stopRecording,
  };
};
