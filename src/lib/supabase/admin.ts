import { createClient } from "@supabase/supabase-js";
import { requireServiceRole } from "@/lib/supabase/env";

export function createAdminClient() {
  const { supabaseUrl, serviceRoleKey } = requireServiceRole();
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
