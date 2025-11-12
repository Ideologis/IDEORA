/**
 * Backend API configuration
 *
 * This project supports both local backend and Supabase Edge Functions.
 * 
 * To use Supabase Edge Functions (recommended):
 * 1. Set EXPO_PUBLIC_SUPABASE_URL in your .env file
 * 2. Set EXPO_PUBLIC_SUPABASE_ANON_KEY in your .env file
 * 3. The API will automatically use Supabase Edge Functions
 *
 * To use local backend (legacy):
 * 1. Set EXPO_PUBLIC_API_URL to your local backend URL
 * 2. Set EXPO_PUBLIC_USE_SUPABASE=false
 *
 * Supabase Edge Functions URL format:
 * https://[project-ref].supabase.co/functions/v1/[function-name]
 */

// Supabase configuration
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";
export const USE_SUPABASE = process.env.EXPO_PUBLIC_USE_SUPABASE !== "false" && !!SUPABASE_URL;

// Local backend configuration (fallback)
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";

// Supabase Edge Functions base URL
export const SUPABASE_FUNCTIONS_URL = SUPABASE_URL 
  ? `${SUPABASE_URL}/functions/v1`
  : "";

/**
 * API endpoint paths
 * Automatically uses Supabase Edge Functions if configured, otherwise falls back to local backend
 */
export const API_ENDPOINTS = {
  TRANSCRIBE: USE_SUPABASE 
    ? `${SUPABASE_FUNCTIONS_URL}/transcribe`
    : `${API_BASE_URL}/transcribe`,
  PARSE_REMINDER: USE_SUPABASE
    ? `${SUPABASE_FUNCTIONS_URL}/parse-reminder`
    : `${API_BASE_URL}/api/reminders/parse`,
} as const;

// Log configuration in development
if (process.env.NODE_ENV !== "production") {
  if (USE_SUPABASE) {
    console.log("✅ Using Supabase Edge Functions");
    console.log("Supabase URL:", SUPABASE_URL);
    console.log("API Endpoints:", API_ENDPOINTS);
    console.log("Anon Key configured:", SUPABASE_ANON_KEY ? `Yes (length: ${SUPABASE_ANON_KEY.length})` : "No");
    if (SUPABASE_ANON_KEY) {
      console.log("Anon Key prefix:", SUPABASE_ANON_KEY.substring(0, 20) + "...");
    } else {
      console.error("❌ EXPO_PUBLIC_SUPABASE_ANON_KEY is not set in environment variables!");
      console.error("Please check your .env file and make sure it contains:");
      console.error("EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here");
    }
  } else {
    console.log("⚠️ Using local backend");
    console.log("API Base URL:", API_BASE_URL);
    if (API_BASE_URL.includes("localhost")) {
      console.warn(
        "⚠️ Warning: Using localhost may not work on physical devices.\n" +
          "If you're testing on a physical device, set EXPO_PUBLIC_API_URL to your computer's IP address.\n" +
          "Or switch to Supabase Edge Functions by setting EXPO_PUBLIC_SUPABASE_URL."
      );
    }
  }
}
