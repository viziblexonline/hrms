import { NextResponse } from "next/server";
import { appOrigin, googleOAuthConfigured } from "@/lib/local-session";

export async function GET(request: Request) {
  if (!googleOAuthConfigured()) {
    return NextResponse.redirect(
      `${appOrigin(request)}/login?error=google_not_configured`
    );
  }

  const { searchParams } = new URL(request.url);
  const origin = appOrigin(request);
  const role = searchParams.get("role") === "teacher" ? "teacher" : "student";
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!.trim();
  const redirectUri = `${origin}/api/auth/google/callback`;

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "select_account");
  url.searchParams.set("state", role);

  return NextResponse.redirect(url);
}
