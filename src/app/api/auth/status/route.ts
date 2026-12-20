import { NextResponse } from "next/server";
import { googleOAuthConfigured } from "@/lib/local-session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isSupabaseReachable } from "@/lib/supabase/reachability";

export async function GET() {
  const configured = isSupabaseConfigured();
  const reachable = configured ? await isSupabaseReachable() : false;
  return NextResponse.json({
    supabaseConfigured: configured,
    supabaseReachable: reachable,
    googleDirect: googleOAuthConfigured(),
    mode: reachable ? "supabase" : "local",
  });
}
