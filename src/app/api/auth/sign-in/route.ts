import { guard, jsonError } from "@/lib/http";
import { isRecord, parseEmail, readJson } from "@/lib/giftree/parse";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  return guard(async () => {
    const body = await readJson(request);
    const email = isRecord(body) ? parseEmail(body.email) : null;
    const password =
      isRecord(body) && typeof body.password === "string" ? body.password : "";
    if (!email || password.length < 1) {
      return jsonError(401, "Email or password is incorrect.");
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      return jsonError(401, "Email or password is incorrect.");
    }
    return Response.json({ ok: true });
  });
}
