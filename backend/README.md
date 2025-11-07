# Ideora Backend - Speech-to-Text Transcription Server

This backend server handles audio transcription using OpenAI's Whisper API.

## Setup

1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```

2. Create a `.env` file in the `backend` directory:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   PORT=3000
   ```

3. Get your OpenAI API key:
   - Sign up at [OpenAI](https://platform.openai.com/)
   - Navigate to API Keys section
   - Create a new API key
   - Copy it to your `.env` file

## Running the Server

### Development Mode (with auto-reload):
```bash
npm run dev
```

### Production Mode:
```bash
npm start
```

The server will start on `http://localhost:3000` (or the port specified in `.env`).

## API Endpoints

### POST `/transcribe`
Transcribes an audio file using OpenAI's Whisper model.

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: FormData with `audio` field containing the audio file

**Response:**
```json
{
  "transcript": "The transcribed text from the audio"
}
```

**Example:**
```javascript
const formData = new FormData();
formData.append('audio', audioFile);

const response = await fetch('http://localhost:3000/transcribe', {
  method: 'POST',
  body: formData
});

const data = await response.json();
console.log(data.transcript);
```

### GET `/health`
Health check endpoint.

**Response:**
```json
{
  "status": "ok"
}
```

## Configuration

Update the API URL in your Expo app's `config/api.ts` file:
- For local development with emulator/simulator: Use `http://localhost:3000`
- For physical device: Use your computer's local IP address (e.g., `http://192.168.1.100:3000`)
- For production: Use your deployed backend URL

## Notes

- The server automatically cleans up uploaded files after transcription
- Maximum file size: 25MB (OpenAI Whisper limit)
- Supported audio formats: MP3, MP4, MPEG, MPGA, M4A, WAV, WEBM

## Troubleshooting

1. **CORS errors**: Make sure CORS is enabled (it is by default)
2. **File upload fails**: Check that the uploads directory exists and is writable
3. **Transcription fails**: Verify your OpenAI API key is correct and has credits
4. **Connection refused**: Ensure the server is running and the port is correct

