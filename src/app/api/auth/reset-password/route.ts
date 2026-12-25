import { guard, jsonError } from "@/lib/http";
import { isRecord, readJson } from "@/lib/giftree/parse";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  return guard(async () => {
    const body = await readJson(request);
    const password =
      isRecord(body) && typeof body.password === "string" ? body.password : "";
    const confirm =
      isRecord(body) && typeof body.confirmPassword === "string"
        ? body.confirmPassword
        : "";
    if (password.length < 8) {
      return jsonError(400, "Use at least 8 characters.");
    }
    if (password !== confirm) {
      return jsonError(400, "Those passwords do not match.");
    }

    const supabase = await createClient();
    const { data, error: userError } = await supabase.auth.getUser();
    if (userError || !data.user) {
      return jsonError(400, "This link no longer works.");
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return jsonError(400, "This link no longer works.");
    }
    return Response.json({ ok: true });
  });
}
