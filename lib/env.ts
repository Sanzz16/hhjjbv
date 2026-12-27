// Central environment reader. Every server env var goes through here so
// Vercel copy-paste issues (stray spaces, surrounding quotes, a trailing
// newline) can never make a filled-in variable look "missing".
// Also accepts common alias names (e.g. SUPABASE_URL for
// NEXT_PUBLIC_SUPABASE_URL) so either naming works.

function clean(v?: string | null): string {
  if (v == null) return "";
  return String(v).trim().replace(/^["']|["']$/g, "").trim();
}

/** First non-empty cleaned value among the given env var names. */
export function env(...names: string[]): string {
  for (const name of names) {
    const value = clean(process.env[name]);
    if (value) return value;
  }
  return "";
}

export const supabaseUrl = () => env("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL");
export const supabaseAnonKey = () => env("NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY");
export const supabaseServiceKey = () => env("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SERVICE_KEY");
export const sessionSecret = () => env("SESSION_SECRET");
export const telegramToken = () => env("TELEGRAM_BOT_TOKEN");
export const telegramChatId = () => env("TELEGRAM_CHAT_ID");
export const developerUsername = () => env("DEVELOPER_USERNAME");
export const developerPassword = () => env("DEVELOPER_PASSWORD");
export const openRouterKey = () => env("OPENROUTER_API_KEY");
export const openRouterModel = () => env("OPENROUTER_IMAGE_MODEL");
export const openRouterBaseUrl = () => env("OPENROUTER_BASE_URL").replace(/\/$/, "") || "https://openrouter.ai/api/v1";
export const turnUrl = () => env("NEXT_PUBLIC_TURN_URL", "TURN_URL");
export const turnUsername = () => env("NEXT_PUBLIC_TURN_USERNAME", "TURN_USERNAME");
export const turnCredential = () => env("NEXT_PUBLIC_TURN_CREDENTIAL", "TURN_CREDENTIAL");

export type EnvStatus = { name: string; present: boolean; source: string | null };

/** Diagnostic list: which variable, whether it is filled, and which exact
 *  env name supplied it (so typos like a wrong name show up immediately).
 *  Never returns the values themselves. */
export function envStatus(): EnvStatus[] {
  const checks: Array<[string, string[]]> = [
    ["NEXT_PUBLIC_SUPABASE_URL", ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"]],
    ["NEXT_PUBLIC_SUPABASE_ANON_KEY", ["NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY"]],
    ["SUPABASE_SERVICE_ROLE_KEY", ["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SERVICE_KEY"]],
    ["SESSION_SECRET", ["SESSION_SECRET"]],
    ["TELEGRAM_BOT_TOKEN", ["TELEGRAM_BOT_TOKEN"]],
    ["TELEGRAM_CHAT_ID", ["TELEGRAM_CHAT_ID"]],
    ["DEVELOPER_USERNAME", ["DEVELOPER_USERNAME"]],
    ["DEVELOPER_PASSWORD", ["DEVELOPER_PASSWORD"]],
    ["OPENROUTER_API_KEY", ["OPENROUTER_API_KEY"]],
    ["OPENROUTER_IMAGE_MODEL", ["OPENROUTER_IMAGE_MODEL"]],
    ["NEXT_PUBLIC_TURN_URL", ["NEXT_PUBLIC_TURN_URL", "TURN_URL"]]
  ];
  return checks.map(([name, aliases]) => {
    const source = aliases.find(a => clean(process.env[a])) || null;
    return { name, present: !!source, source };
  });
}
