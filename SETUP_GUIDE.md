# Speech-to-Text Setup Guide

This guide will help you set up the speech-to-text functionality with the backend service.

## Prerequisites

1. Node.js installed on your computer
2. An OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

## Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install backend dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the `backend` directory:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   PORT=3000
   ```
   Replace `your_openai_api_key_here` with your actual OpenAI API key.

4. Start the backend server:
   ```bash
   npm run dev
   ```
   The server should start on `http://localhost:3000`

## Frontend Setup

1. Install frontend dependencies (from project root):
   ```bash
   npm install
   ```

2. Update the API URL in `config/api.ts`:
   - **For iOS Simulator/Android Emulator**: Use `http://localhost:3000`
   - **For Physical Device**: Use your computer's local IP address
     - Windows: Run `ipconfig` and use your IPv4 address
     - Mac/Linux: Run `ifconfig` or `ip addr` and use your local IP
     - Example: `http://192.168.1.100:3000`

3. To find your local IP address:
   - **Windows**: Open Command Prompt and run `ipconfig`, look for "IPv4 Address"
   - **Mac/Linux**: Open Terminal and run `ifconfig` or `ip addr`, look for inet address under your network interface

## Testing

1. Make sure the backend server is running

2. Start your Expo app:
   ```bash
   npx expo start
   ```

3. Test the voice recording:
   - Tap the microphone button
   - Speak into the microphone
   - Tap stop to transcribe your speech

## Troubleshooting

### Backend Issues

1. **"Cannot find module" errors**: Run `npm install` in the backend directory
2. **"OPENAI_API_KEY not configured"**: Make sure your `.env` file exists and has the correct API key
3. **Port already in use**: Change the PORT in `.env` to a different port (e.g., 3001)

### Frontend Issues

1. **"Cannot connect to backend"**:
   - Verify the backend server is running
   - Check that the API URL in `config/api.ts` matches your setup
   - For physical devices, ensure both your device and computer are on the same network
   - Try accessing the health endpoint: `http://YOUR_IP:3000/health`

2. **"Module not found" errors**: Run `npm install` in the project root

3. **CORS errors**: The backend should handle CORS automatically, but if you see errors, check that the backend server is running

### Network Configuration for Physical Devices

When testing on a physical device:

1. Find your computer's local IP address (see above)
2. Update `config/api.ts` with your IP:
   ```typescript
   export const API_BASE_URL = "http://YOUR_IP:3000";
   ```
3. Make sure your phone and computer are on the same Wi-Fi network
4. If using a firewall, allow connections on port 3000

## Production Deployment

For production, you'll want to:

1. Deploy the backend server to a hosting service (Heroku, Railway, Render, etc.)
2. Update `config/api.ts` with your production backend URL
3. Set environment variables on your hosting platform
4. Consider adding authentication to protect your API endpoints

## Cost Considerations

OpenAI's Whisper API pricing:
- $0.006 per minute of audio
- Very affordable for most use cases

You can monitor your usage at [OpenAI's usage dashboard](https://platform.openai.com/usage).

