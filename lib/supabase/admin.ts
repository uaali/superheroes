import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Full-access client using the secret key. Server only. It ignores database rules, so use it sparingly. */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_SECRET_KEY is missing. Add it to .env.local.");
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
