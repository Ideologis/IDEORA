import { guard } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  return guard(async () => {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return Response.json({ ok: true });
  });
}
