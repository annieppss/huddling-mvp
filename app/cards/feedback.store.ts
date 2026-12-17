import { getAuthenticatedClient } from "@/app/cards/supabase.client";
import { isSupabaseConfigured } from "@/app/cards/supabase.config";

export const feedbackKey = "igemwoyak.feedback.v1";
export type FeedbackView = "idle" | "after-save" | "open" | "minimized" | "done";

// Only carry a successful action across the return to the cabinet.
let trigger: "practice" | "save" | undefined;
let fallback: "minimized" | "done" | undefined;

export function requestFeedback(action: "practice" | "save") {
  trigger = action;
}

export function rememberFeedback(value: "minimized" | "done") {
  fallback = value;
  try {
    localStorage.setItem(feedbackKey, value);
  } catch {
    // Private browsing may only allow a per-tab preference.
  }
}

export function feedbackOnArrival(cardCount: number): FeedbackView {
  const action = trigger;
  trigger = undefined;
  if (!isSupabaseConfigured) return "idle";
  let status;
  try {
    status = localStorage.getItem(feedbackKey);
  } catch {
    status = fallback;
  }
  if (status === "done" || status === "minimized") return status;
  if (action === "practice") return "open";
  if (action === "save" && cardCount === 1) return "after-save";
  return "idle";
}

type FeedbackSubmission = {
  understood_at: string;
  guide_helpfulness: string;
  difficulties: string[];
  name_feedback: string;
  design_issues: string[];
  reuse_intent: string;
  improvement: string | null;
};

export async function submitFeedback(answers: FeedbackSubmission) {
  const { client } = await getAuthenticatedClient();
  // An INSERT has no readback. The database assigns the timestamp and deduplication key.
  const { error } = await client
    .from("app_feedback")
    .insert(answers)
    .abortSignal(AbortSignal.timeout(15000));
  // A retry after a lost response or another tab's submission cannot insert twice.
  if (error && error.code !== "23505") throw error;
  rememberFeedback("done");
  return error ? "duplicate" : "saved";
}
