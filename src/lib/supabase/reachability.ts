import { getSupabaseEnv, isSupabaseConfigured } from "./config";

let cached: { ok: boolean; at: number } | null = null;
const TTL_MS = 30_000;

/** True only when Supabase URL is set AND the project host answers. */
export async function isSupabaseReachable(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  if (cached && Date.now() - cached.at < TTL_MS) return cached.ok;

  const { url, anonKey } = getSupabaseEnv();
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/health`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    cached = { ok: res.ok, at: Date.now() };
    return cached.ok;
  } catch {
    cached = { ok: false, at: Date.now() };
    return false;
  }
}
