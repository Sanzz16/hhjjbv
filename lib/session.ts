import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import { env, sessionSecret, supabaseServiceKey, supabaseUrl } from "@/lib/env";

export const COOKIE = "rooms_session";
export const DEV_COOKIE = "rooms_dev_session";

export function setup() {
  const url = supabaseUrl();
  const key = supabaseServiceKey();
  const secret = sessionSecret();
  if (!url || !key || !secret) return null;
  return { db: createClient(url, key, { auth: { persistSession: false } }), secret };
}

/** Names of the server env vars that are currently missing (for diagnostics). */
export function missingEnv(): string[] {
  const missing: string[] = [];
  if (!supabaseUrl()) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!supabaseServiceKey()) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!sessionSecret()) missing.push("SESSION_SECRET");
  return missing;
}

export function configError(): string {
  const missing = missingEnv();
  return `Server belum dikonfigurasi. Variabel yang kosong: ${missing.join(", ") || "tidak diketahui"}. Buka /api/env-check untuk melihat statusnya, isi di Vercel > Settings > Environment Variables (centang Production), lalu Redeploy.`;
}

export const sign = (value: string, secret: string) => createHmac("sha256", secret).update(value).digest("base64url");
export const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

/** Returns the logged-in username key, or null. */
export function sessionUser(request: NextRequest, secret: string): string | null {
  const [payload, signature] = (request.cookies.get(COOKIE)?.value || "").split(".");
  if (!payload || !signature || !same(Buffer.from(signature), Buffer.from(sign(payload, secret)))) return null;
  const session = JSON.parse(Buffer.from(payload, "base64url").toString());
  return session.exp > Date.now() ? session.u : null;
}

function signedPayload(request: NextRequest, cookie: string, secret: string): any | null {
  try {
    const [payload, signature] = (request.cookies.get(cookie)?.value || "").split(".");
    if (!payload || !signature || !same(Buffer.from(signature), Buffer.from(sign(payload, secret)))) return null;
    const session = JSON.parse(Buffer.from(payload, "base64url").toString());
    return session.exp > Date.now() ? session : null;
  } catch {
    return null;
  }
}

/** Returns true when the request carries a valid developer session. */
export function devSession(request: NextRequest, secret: string): boolean {
  const session = signedPayload(request, DEV_COOKIE, secret);
  return !!session && session.role === "developer";
}

/** Builds a signed developer-session cookie value. */
export function devCookieValue(secret: string, maxAgeSeconds: number): string {
  const payload = Buffer.from(JSON.stringify({ u: "developer", role: "developer", exp: Date.now() + maxAgeSeconds * 1000 })).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export type BanState = {
  banned: boolean;
  permanent: boolean;
  until: string | null;
  reason: string;
};

/** Reads the ban columns of an account row (columns exist after setup.sql). */
export function banState(row: any): BanState {
  const until = row?.banned_until ? String(row.banned_until) : null;
  const permanent = !!row?.banned_permanent;
  const activeTimed = !!until && new Date(until).getTime() > Date.now();
  return {
    banned: permanent || activeTimed,
    permanent,
    until: permanent ? null : until,
    reason: String(row?.ban_reason || "")
  };
}

export function banMessage(state: BanState): string {
  if (state.permanent) return "Akun kamu telah dibanned permanen oleh developer.";
  if (state.until) {
    const when = new Date(state.until).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
    return `Akun kamu sedang dibanned sampai ${when}.${state.reason ? ` Alasan: ${state.reason}` : ""}`;
  }
  return "Akun kamu telah dibanned oleh developer.";
}

type DbClient = ReturnType<typeof setup> extends { db: infer D } | null ? D : never;

/** Best-effort write to the developer log table (setup.sql). Never throws. */
export async function writeLog(db: DbClient, kind: string, usernameKey: string | null, detail: string) {
  try {
    await (db as any).from("dev_logs").insert({ kind, username_key: usernameKey, detail: detail.slice(0, 300) });
  } catch {
    // Table may not exist yet — logging must never break the main action.
  }
}
