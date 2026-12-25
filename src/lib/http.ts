import { ConfigError } from "@/lib/supabase/env";

export function jsonError(
  status: number,
  error: string,
  extra?: Record<string, unknown>,
) {
  return Response.json({ error, ...extra }, { status });
}

export async function guard(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ConfigError) {
      return jsonError(503, "Server configuration is incomplete.");
    }
    console.error(error);
    return jsonError(500, "Something went wrong.");
  }
}
