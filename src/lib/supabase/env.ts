function present(name: string): string | null {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    return null;
  }
  return value;
}

export class ConfigError extends Error {
  constructor() {
    super("Server configuration is incomplete.");
    this.name = "ConfigError";
  }
}

export function requireSupabaseAuth() {
  const supabaseUrl = present("NEXT_PUBLIC_SUPABASE_URL");
  const supabaseAnonKey = present("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new ConfigError();
  }
  return { supabaseUrl, supabaseAnonKey };
}

export function requireServiceRole() {
  const auth = requireSupabaseAuth();
  const serviceRoleKey = present("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceRoleKey) {
    throw new ConfigError();
  }
  return { ...auth, serviceRoleKey };
}

export function requirePaystack() {
  const paystackSecretKey = present("PAYSTACK_SECRET_KEY");
  if (!paystackSecretKey) {
    throw new ConfigError();
  }
  return { paystackSecretKey };
}

export function appOrigin(request: Request): string {
  return present("NEXT_PUBLIC_APP_URL") ?? new URL(request.url).origin;
}
