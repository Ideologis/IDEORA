import { connection } from "next/server";
import { guard } from "@/lib/http";
import { appOrigin } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  await connection();
  return guard(async () => {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const next = url.searchParams.get("next") ?? "/dashboard";
    const safeNext =
      next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
    const origin = appOrigin(request);
    if (!code) {
      return Response.redirect(`${origin}/reset-password?error=expired`);
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return Response.redirect(`${origin}/reset-password?error=expired`);
    }
    return Response.redirect(`${origin}${safeNext}`);
  });
}
