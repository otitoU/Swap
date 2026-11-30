import { createClient } from "@supabase/supabase-js";
import { config } from "@/config";

// Placeholder values let the static build succeed before env vars are set;
// auth calls will fail until NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY are configured.
export const supabase = createClient(
  config.supabase.url || "http://localhost:54321",
  config.supabase.anonKey || "public-anon-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
    },
  }
);
