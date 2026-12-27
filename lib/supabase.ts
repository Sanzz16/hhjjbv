import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type PublicConfig = {
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  turnUrl: string | null;
  turnUsername: string | null;
  turnCredential: string | null;
};

let cachedConfig: PublicConfig | null = null;
let client: SupabaseClient | null = null;
let clientKey = "";

function clean(v?: string) {
  return v?.trim().replace(/^["']|["']$/g, "").trim() || "";
}

/** Build-time values (inlined by Next.js). Kept as an instant fallback. */
function buildTimeConfig(): PublicConfig {
  return {
    supabaseUrl: clean(process.env.NEXT_PUBLIC_SUPABASE_URL) || null,
    supabaseAnonKey: clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) || null,
    turnUrl: clean(process.env.NEXT_PUBLIC_TURN_URL) || null,
    turnUsername: clean(process.env.NEXT_PUBLIC_TURN_USERNAME) || null,
    turnCredential: clean(process.env.NEXT_PUBLIC_TURN_CREDENTIAL) || null
  };
}

/**
 * Loads the public config from the server at runtime. This is what makes
 * env vars added in Vercel work without a rebuild: NEXT_PUBLIC_* values
 * baked in at build time may be empty if they were added afterwards.
 */
export async function loadPublicConfig(force = false): Promise<PublicConfig> {
  if (cachedConfig && !force) return cachedConfig;
  try {
    const res = await fetch("/api/public-config", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as PublicConfig;
      const built = buildTimeConfig();
      cachedConfig = {
        supabaseUrl: data.supabaseUrl || built.supabaseUrl,
        supabaseAnonKey: data.supabaseAnonKey || built.supabaseAnonKey,
        turnUrl: data.turnUrl || built.turnUrl,
        turnUsername: data.turnUsername || built.turnUsername,
        turnCredential: data.turnCredential || built.turnCredential
      };
      return cachedConfig;
    }
  } catch {
    // Fall through to build-time values.
  }
  cachedConfig = buildTimeConfig();
  return cachedConfig;
}

export function getPublicConfigSync(): PublicConfig {
  return cachedConfig || buildTimeConfig();
}

/** Returns the browser Supabase client for the current config, or null. */
export function getSupabaseClient(config?: PublicConfig): SupabaseClient | null {
  const cfg = config || getPublicConfigSync();
  const { supabaseUrl, supabaseAnonKey } = cfg;
  if (!supabaseUrl || !supabaseAnonKey) return null;
  const key = `${supabaseUrl}|${supabaseAnonKey}`;
  if (!client || clientKey !== key) {
    client = createClient(supabaseUrl, supabaseAnonKey);
    clientKey = key;
  }
  return client;
}

/**
 * Legacy synchronous export. Prefer loadPublicConfig() + getSupabaseClient()
 * in async code paths so runtime env vars are honored.
 */
export const supabase: SupabaseClient | null = (() => {
  const cfg = buildTimeConfig();
  return cfg.supabaseUrl && cfg.supabaseAnonKey ? createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
})();
