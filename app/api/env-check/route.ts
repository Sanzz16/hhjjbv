import { NextResponse } from "next/server";
import { envStatus } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Diagnostics: open /api/env-check to see which env vars Vercel is actually
// providing to this deployment. Values are never exposed — only present /
// missing and which variable name supplied the value.
export async function GET() {
  const vars = envStatus();
  const missing = vars.filter(v => !v.present && !v.name.startsWith("NEXT_PUBLIC_TURN") && v.name !== "OPENROUTER_IMAGE_MODEL").map(v => v.name);
  return NextResponse.json(
    { ok: missing.length === 0, missing, vars },
    { headers: { "cache-control": "no-store" } }
  );
}
