import { isDeviceApp } from "@/app/cards/app-platform";
import { isSupabaseConfigured } from "@/app/cards/supabase.config";

export function PhotoPrivacyNotice() {
  return (
    <p className="text-sm leading-relaxed text-muted break-keep">
      이름, 연락처, 환자·진료 정보는 가리고 제품 포장만 올려 주세요.
      {isDeviceApp || !isSupabaseConfigured
        ? " 사진은 이 기기에 저장돼요."
        : " 웹에서 저장한 사진과 기록은 Supabase의 인도(뭄바이) 서버에 보관돼요."}
      {!isDeviceApp && (
        <a href="/mobile/privacy" target="_blank" rel="noopener noreferrer" className="ml-1 font-semibold underline underline-offset-2">
          개인정보 처리방침
        </a>
      )}
    </p>
  );
}
