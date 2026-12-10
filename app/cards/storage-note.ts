import { isSupabaseConfigured } from "@/app/cards/supabase.config";

export const STORAGE_NOTE = isSupabaseConfigured
  ? "뭐약기록은 이 브라우저의 익명 계정에 저장돼요. 브라우저 데이터를 지우거나 다른 브라우저로 열면 볼 수 없어요. 선물할 뭐약기록은 PNG로 내려받아 두세요."
  : "뭐약기록은 이 브라우저에만 저장돼요. 다른 브라우저나 기기에서는 보이지 않아요. 선물할 뭐약기록은 PNG로 내려받아 두세요.";
