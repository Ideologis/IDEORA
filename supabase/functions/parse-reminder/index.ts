// @ts-ignore Deno URL imports are resolved by Deno runtime
/* eslint-disable import/no-unresolved */
// @ts-ignore Deno URL imports are resolved by Deno runtime
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

declare const Deno: { env: { get(name: string): string | undefined } };

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

if (!GEMINI_API_KEY) {
  console.error("❌ GEMINI_API_KEY not set. Run: supabase secrets set GEMINI_API_KEY=your-key");
}

interface ReminderRequest { text: string; currentTimezone?: string; }
interface ParsedReminder {
  task: string;
  datetime: string;
  needsClarification: boolean;
  clarificationMessage?: string;
  confidence?: "high" | "medium" | "low";
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (!GEMINI_API_KEY) {
      return new Response(JSON.stringify({ success: false, error: "Server config error: GEMINI_API_KEY missing" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { text, currentTimezone }: ReminderRequest = await req.json();
    if (!text?.trim()) {
      return new Response(JSON.stringify({ success: false, error: "Text is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const currentDateTime = new Date().toISOString();
    const timezone = currentTimezone || "UTC";

    // Tool definition (Gemini-compliant schema)
    const tools = [
      {
        functionDeclarations: [
          {
            name: "parse_reminder",
            description: "Parse natural language into a structured reminder.",
            parameters: {
              type: "object",
              properties: {
                task: { type: "string", description: "Core task from input." },
                datetime: { type: "string", description: "ISO 8601 or 'unknown' for ambiguities." },
                needsClarification: { type: "boolean", description: "True if time needs clarification." },
                clarificationMessage: { type: "string", description: "Optional clarification prompt." },
                confidence: { type: "string", enum: ["high", "medium", "low"], description: "Parsing confidence." },
              },
              required: ["task", "datetime", "needsClarification"],
            },
          },
        ],
      },
    ];

    // Prompt mirroring SDK's simple content but with tool guidance
    const systemPrompt = `You are an expert reminder parsing assistant, specialized in extracting actionable tasks and precise datetimes from natural language inputs. Your goal is to create reliable, user-friendly reminders by accurately interpreting intent, context, and temporal cues while flagging uncertainties for clarification. Always prioritize user safety by avoiding assumptions about sensitive details (e.g., do not infer locations or contacts without explicit mention).

Current datetime: ${currentDateTime} (ISO format). User timezone: ${timezone} (use this for all relative time calculations; output datetimes in UTC ISO 8601: YYYY-MM-DDTHH:MM:SSZ).

Core Principles:
- Extract the PRIMARY task as a concise, actionable phrase (e.g., "Call John" from "Remind me to call John about the project").
- Parse datetimes rigorously: Convert relative times (e.g., "in 2 hours" → add to current time; "next Tuesday" → nearest future occurrence) and absolute times (e.g., "December 25 at 9am" → full ISO) to UTC ISO 8601. For recurring patterns (e.g., "every Monday"), set datetime to the next instance and note recurrence in clarificationMessage if needed.
- Defaults for incomplete times: "tomorrow" → next day at 9:00 AM; "morning" → 9:00 AM; "afternoon" → 2:00 PM; "evening" → 6:00 PM; "night" → 8:00 PM (all in user timezone, then convert to UTC).
- Ambiguities: If time is unclear (e.g., "at 5" without AM/PM, no date), set datetime to "unknown" and needsClarification to true with a helpful, concise clarificationMessage (e.g., "AM or PM?"). For multi-task inputs, prioritize the most urgent/actionable one; flag others in clarificationMessage.
- Confidence: "high" for explicit, unambiguous inputs; "medium" for relative times with assumptions; "low" for vague or incomplete phrases.
- ALWAYS call the parse_reminder tool exactly once per input—do not generate text responses, explanations, or multiple calls. Use the tool's schema strictly; fill optional fields only when relevant.

Few-Shot Examples (Input → Tool Args):
1. Input: "Call John tomorrow at 3pm about the meeting." → { "task": "Call John about the meeting", "datetime": "2025-11-12T15:00:00Z", "needsClarification": false, "confidence": "high" } (Assumes user timezone; next Tuesday if "tomorrow" aligns).
2. Input: "Buy groceries in 2 hours." → { "task": "Buy groceries", "datetime": "2025-11-11T17:00:00Z", "needsClarification": false, "confidence": "high" } (Adds 2 hours to current time).
3. Input: "Meeting at 5." → { "task": "Meeting", "datetime": "unknown", "needsClarification": true, "clarificationMessage": "What time zone? AM or PM? Full date?", "confidence": "low" } (Ambiguous hour).
4. Input: "Remind me weekly on Fridays to exercise." → { "task": "Exercise", "datetime": "2025-11-14T09:00:00Z", "needsClarification": true, "clarificationMessage": "Preferred time on Fridays? (Set for next Friday; confirm recurrence setup.)", "confidence": "medium" } (Next Friday at default morning; flag recurrence).
5. Input: "IDEORA is already working—no action needed." → { "task": "Check IDEORA status", "datetime": "unknown", "needsClarification": true, "clarificationMessage": "No time specified. When should I remind you to follow up?", "confidence": "low" } (Infers minimal task from statement; seeks timing).

USER INPUT: ${text}

Respond ONLY by calling the parse_reminder tool with the extracted parameters.`;

    // REST equivalent of SDK's generateContent (using Gemini 2.5 Flash)
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: systemPrompt }] }],
        tools,
        generationConfig: { temperature: 0.1, maxOutputTokens: 500 },
      }),
    });

   if (!response.ok) {
      const errorDetails = await response.text();
      console.error("Gemini API error:", { status: response.status, details: errorDetails });
      throw new Error(`Gemini API failed: ${response.status} - ${errorDetails}`);
    }

    const data = await response.json();

    if (!data.candidates?.[0]?.content?.parts?.[0]) {
      throw new Error("Invalid response: No parts in Gemini output");
    }

    const part = data.candidates[0].content.parts[0];
    let parsedReminder: ParsedReminder;

    if (part.functionCall) {
      const { name, args } = part.functionCall;
      if (name !== "parse_reminder") {
        throw new Error(`Unexpected function: ${name}`);
      }
      parsedReminder = {
        task: args.task,
        datetime: args.datetime,
        needsClarification: args.needsClarification,
        clarificationMessage: args.clarificationMessage,
        confidence: args.confidence || "medium",
      };
      console.log("✅ Tool called successfully:", { task: parsedReminder.task, datetime: parsedReminder.datetime });
    } else {
      throw new Error("No tool call; unexpected text response.");
    }

    if (!parsedReminder.task || parsedReminder.datetime === undefined) {
      throw new Error("Missing required fields from tool args");
    }

    return new Response(
      JSON.stringify({
        success: true,
        reminder: parsedReminder,
        originalText: text,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Parse error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: "Failed to parse reminder",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});