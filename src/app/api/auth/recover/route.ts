import { guard, jsonError } from "@/lib/http";
import { isRecord, parseEmail, readJson } from "@/lib/giftree/parse";
import { appOrigin } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

const SENT = {
  message: "If an account exists for that email, a reset link has been sent.",
};

export async function POST(request: Request) {
  return guard(async () => {
    const body = await readJson(request);
    const raw = isRecord(body) && typeof body.email === "string" ? body.email : "";
    if (raw.trim() === "") {
      return jsonError(400, "Enter your email.");
    }
    const email = parseEmail(raw);
    if (email) {
      const supabase = await createClient();
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${appOrigin(request)}/auth/confirm?next=/reset-password`,
      });
    }
    return Response.json(SENT);
  });
}
