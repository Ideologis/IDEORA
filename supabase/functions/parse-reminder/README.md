# Parse Reminder Edge Function

This Supabase Edge Function parses natural language reminders and extracts task and datetime information using Google's Gemini API.

## Features

✅ **Multiple Model Fallback**: Automatically tries different Gemini models if one fails
- gemini-1.5-flash-latest (primary)
- gemini-1.5-flash (fallback)
- gemini-1.5-pro (fallback)
- gemini-pro (fallback)

✅ **Comprehensive Error Handling**
- Detailed error messages with status codes
- JSON parsing with error recovery
- Response validation
- Network error handling

✅ **Security**
- JWT authentication via Supabase
- API keys stored as Supabase secrets
- No sensitive data exposed

## Setup

1. **Get Gemini API Key**
   - Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
   - Create an API key
   - Copy the key (starts with `AIza...`)

2. **Set Secret in Supabase**
   ```bash
   supabase secrets set GEMINI_API_KEY=your-api-key-here
   ```

3. **Deploy Function**
   ```bash
   supabase functions deploy parse-reminder
   ```

## API Usage

### Request
```bash
POST https://your-project.supabase.co/functions/v1/parse-reminder
Authorization: Bearer your-supabase-anon-key
Content-Type: application/json

{
  "text": "Call John at 5pm",
  "currentTimezone": "America/New_York"
}
```

### Response (Success)
```json
{
  "success": true,
  "reminder": {
    "task": "Call John",
    "datetime": "2024-01-15T17:00:00",
    "needsClarification": false,
    "confidence": "high"
  },
  "originalText": "Call John at 5pm"
}
```

### Response (Error)
```json
{
  "success": false,
  "error": "Failed to parse reminder",
  "details": "Error message here"
}
```

## Error Codes

- `400`: Bad Request (missing or invalid input)
- `401`: Authentication Failed (invalid Gemini API key)
- `403`: Access Forbidden (API key doesn't have permission)
- `404`: Model Not Found (Gemini API model unavailable)
- `500`: Server Error (internal error)

## Troubleshooting

### "GEMINI_API_KEY is not configured"
- Set the secret: `supabase secrets set GEMINI_API_KEY=your-key`
- Redeploy the function after setting the secret

### "Gemini API error: Not Found"
- The function will automatically try multiple models
- Check that your API key is valid
- Verify access in Google AI Studio

### "Authentication failed"
- Verify your Gemini API key is correct
- Check that the key hasn't expired
- Ensure the key has necessary permissions

## Logs

View function logs:
```bash
supabase functions logs parse-reminder
```

The function logs detailed information about:
- Which model was successfully used
- Failed model attempts
- Error details for debugging

