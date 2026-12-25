import { guard, jsonError } from "@/lib/http";
import { isRecord, parseEmail, readJson } from "@/lib/giftree/parse";
import { appOrigin } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  return guard(async () => {
    const body = await readJson(request);
    if (!isRecord(body) || body.termsAccepted !== true) {
      return jsonError(400, "Agree to the terms to create an account.");
    }
    const name =
      typeof body.name === "string" ? body.name.trim() : "";
    const email = parseEmail(body.email);
    const password = typeof body.password === "string" ? body.password : "";
    if (name.length < 1 || name.length > 80) {
      return jsonError(400, "Add your name.");
    }
    if (!email) {
      return jsonError(400, "Enter a valid email.");
    }
    if (password.length < 8) {
      return jsonError(400, "Use at least 8 characters.");
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name },
        emailRedirectTo: `${appOrigin(request)}/auth/confirm?next=/dashboard`,
      },
    });
    if (error || !data.user) {
      return jsonError(400, "The account could not be created.");
    }
    return Response.json({ userId: data.user.id }, { status: 201 });
  });
}
