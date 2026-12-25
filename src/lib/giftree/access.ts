import { jsonError } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function requireUser(): Promise<
  | { supabase: SupabaseClient; user: User; response: null }
  | { supabase: SupabaseClient; user: null; response: Response }
> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return {
      supabase,
      user: null,
      response: jsonError(401, "Sign in to continue."),
    };
  }
  return { supabase, user: data.user, response: null };
}
