// Backend API configuration
// For local development, use your local IP address or localhost
// For production, replace with your deployed backend URL

// You can set this via environment variable or hardcode it
// For Expo, you might want to use Constants.expoConfig?.extra?.apiUrl

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";

export const API_ENDPOINTS = {
  TRANSCRIBE: `${API_BASE_URL}/transcribe`,
  HEALTH: `${API_BASE_URL}/health`,
};

