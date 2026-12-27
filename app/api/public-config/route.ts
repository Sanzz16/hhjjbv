import { NextResponse } from "next/server";
import { supabaseAnonKey, supabaseUrl, turnCredential, turnUrl, turnUsername } from "@/lib/env";

// Runtime public config for the browser. NEXT_PUBLIC_* values are inlined
// at build time, so env vars added after a deployment never reach the
// client until a rebuild. Serving them from the server at request time
// makes env vars added in Vercel take effect on the next page load.
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      supabaseUrl: supabaseUrl() || null,
      supabaseAnonKey: supabaseAnonKey() || null,
      turnUrl: turnUrl() || null,
      turnUsername: turnUsername() || null,
      turnCredential: turnCredential() || null
    },
    { headers: { "cache-control": "no-store" } }
  );
}
