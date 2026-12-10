import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabasePublishableKey, supabaseUrl } from "@/app/cards/supabase.config";

let client: SupabaseClient | undefined;
let sessionRequest: Promise<string> | undefined;

function getClient() {
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Supabase is not configured");
  }

  client ??= createClient(supabaseUrl, supabasePublishableKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });

  return client;
}

async function startSession(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;

  const { data: created, error } = await supabase.auth.signInAnonymously();
  if (error || !created.user) {
    throw error ?? new Error("Anonymous sign-in failed");
  }

  return created.user.id;
}

// Returns a client that already has a session. Concurrent callers share one sign-in
// so a single browser never creates more than one anonymous user.
export async function getAuthenticatedClient() {
  const supabase = getClient();

  sessionRequest ??= startSession(supabase).catch((error: unknown) => {
    sessionRequest = undefined;
    throw error;
  });

  return { client: supabase, userId: await sessionRequest };
}
