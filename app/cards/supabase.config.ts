// NEXT_PUBLIC_* values are inlined at build time, so each one must be read by its full name.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// This is the publishable key (safe to expose). Never put the secret key here.
export const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);
