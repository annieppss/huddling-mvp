import { isSupabaseConfigured } from "@/app/cards/supabase.config";
import { isDeviceApp } from "@/app/cards/app-platform";

export const STORAGE_NOTE = isDeviceApp
  ? "모약기록은 이 앱에 저장돼요. 앱을 지우거나 다른 기기에서 열면 기록을 볼 수 없어요. 필요한 공유 카드는 미리 저장해 두세요."
  : isSupabaseConfigured
  ? "모약기록은 이 브라우저의 익명 계정에 저장돼요. 브라우저 데이터를 지우거나 다른 브라우저로 열면 볼 수 없어요. 선물할 모약기록은 PNG로 내려받아 두세요."
  : "모약기록은 이 브라우저에만 저장돼요. 다른 브라우저나 기기에서는 보이지 않아요. 선물할 모약기록은 PNG로 내려받아 두세요.";
