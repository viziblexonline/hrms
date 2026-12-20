import { createHmac, timingSafeEqual } from "crypto";
import { SessionUser } from "./types";

export const LOCAL_SESSION_COOKIE = "hrms_local_session";

function secret() {
  return (
    process.env.HRMS_SESSION_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.SMTP_PASS ||
    "hrms-local-dev-secret"
  );
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function encodeLocalSession(user: SessionUser) {
  const payload = Buffer.from(JSON.stringify(user), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeLocalSession(token: string | undefined | null): SessionUser | null {
  if (!token || !token.includes(".")) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const user = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionUser;
    if (!user?.id || !user?.email || !user?.role) return null;
    return user;
  } catch {
    return null;
  }
}

export function appOrigin(request: Request) {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const hostHeader = request.headers.get("host");
  let host = forwardedHost || hostHeader || url.host;
  if (host.startsWith("0.0.0.0")) host = host.replace("0.0.0.0", "localhost");
  if (host.startsWith("[::]")) host = host.replace("[::]", "localhost");
  const proto =
    request.headers.get("x-forwarded-proto") ||
    (url.protocol === "https:" ? "https" : "http");
  return `${proto}://${host}`;
}

export function googleOAuthConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}
