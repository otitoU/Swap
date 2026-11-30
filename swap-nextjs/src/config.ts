export const config = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000",
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    // The publishable (anon) key is safe to ship to the browser.
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  },
} as const;
