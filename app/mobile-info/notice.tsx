import Link from "next/link";

const support = "sojung661@gmail.com";
const effectiveDate = "2026년 12월 22일";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border-t border-line-subtle pt-5">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="space-y-3 text-muted leading-relaxed">{children}</div>
    </section>
  );
}

function Contact() {
  return <a className="break-all font-semibold text-brand-ink underline" href={"mailto:" + support}>{support}</a>;
}

function Reference({ href, children }: { href: string; children: React.ReactNode }) {
  return <a className="underline underline-offset-2" href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a>;
}

export function MobilePrivacy() {
  return (
    <main className="app-screen space-y-5 break-keep">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">이게모약? 개인정보 처리방침</h1>
        <p className="text-sm text-muted">시행일 {effectiveDate}</p>
        <p className="leading-relaxed">이게모약? 운영자 박소정은 웹 서비스와 iOS·Android 설치형 앱에서 이용자의 정보를 아래와 같이 처리합니다. 문의는 개인정보 보호책임자에게 보내실 수 있습니다.</p>
      </header>

      <aside aria-label="정보 저장 방식 요약" className="panel space-y-3">
        <h2 className="text-lg font-bold">내 기록은 어디에 저장되나요?</h2>
        <p><strong>설치형 앱</strong>은 기록을 설치한 기기에 보관합니다. 회원가입이나 계정 동기화가 없습니다.</p>
        <p><strong>웹 서비스</strong>는 현재 브라우저의 익명 계정에 연결하여 사진과 기록을 Supabase에 저장합니다. 기본 저장 지역은 인도 뭄바이입니다.</p>
        <p className="text-sm text-muted">사진의 글자 인식은 기기에서 실행합니다. 온라인 번역·제품 검색을 사용할 때만 필요한 요청 내용을 외부 서비스로 전송합니다.</p>
      </aside>

      <Section title="1. 처리하는 정보와 목적">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>모약기록</strong> · 이용자가 선택한 제품 사진(파일에 남아 있는 촬영 정보 포함), 제품명과 원문, 용도, 쓰는 법, 날짜, 제품 종류, 분류, 출처와 분류 확인 근거를 기록·검색·수정·공유 카드 생성에 사용합니다.</li>
          <li><strong>웹 이용 정보</strong> · 웹 접속 시 자동 생성되는 익명 사용자 식별자, 인증 세션, 요청 및 접속 관련 정보는 기록에 대한 접근 권한과 서비스 운영·보안에 사용합니다. 별도의 이름이나 이메일로 회원가입을 받지 않습니다.</li>
          <li><strong>기기 설정</strong> · 선택한 별명, 보기·언어·검색·알림 설정, 안내를 본 여부를 해당 기기 또는 브라우저에 저장하여 이용 편의를 제공합니다.</li>
          <li><strong>선택적 의견 제출</strong> · 웹에서 의견을 제출하는 경우 설문 답변, 선택한 개선 의견과 제출 시간, 중복 제출 방지용 해시를 서비스 개선에 사용합니다. 이름이나 원래의 익명 계정 식별자는 의견 테이블에 직접 기록하지 않습니다.</li>
          <li><strong>문의 정보</strong> · 이메일을 보내는 이용자의 이메일 주소, 문의 내용과 필요한 확인 자료를 상담, 개인정보 권리 행사 및 문제 해결에 사용합니다.</li>
        </ul>
        <p>기록 기능 제공에 필요한 정보는 이용자가 요청한 서비스의 처리와 이행을 위해 사용하고, 번역·검색·설문 등 선택 기능은 이용자가 직접 사용하거나 설정한 경우에 처리합니다. 접근 기록은 오류 대응과 서비스 보안 등 운영에 필요한 범위에서 처리합니다.</p>
        <p>현재 서비스는 일반적인 제품 포장과 사용 정보를 기록하는 용도입니다. 환자 이름, 연락처, 주민등록번호, 진료 내역, 개인 처방 정보 등이 들어 있는 사진이나 문구는 가려서 올려 주세요. 만 14세 미만 아동의 개인정보를 별도로 요청하거나 수집하도록 설계하지 않았습니다.</p>
      </Section>

      <Section title="2. 기기에 남는 정보와 보관 방식">
        <p>설치형 앱은 사진과 기록을 기기의 앱 저장소에 보관합니다. 웹은 서버 연결이 구성된 경우 Supabase의 데이터베이스 및 비공개 사진 저장소를 사용하며, 서버 연결이 구성되지 않은 환경에서는 브라우저 저장소에 기록이 남습니다.</p>
        <p>별명, 설정, 익명 웹 인증 세션은 기기 또는 브라우저 저장소에서 관리합니다. 저장된 세션을 삭제하거나 다른 기기·브라우저를 사용하면 이전 기록에 접근하지 못할 수 있습니다. 웹의 브라우저 데이터를 삭제하는 것만으로 원격 서버의 기록까지 삭제되지는 않습니다.</p>
        <p>스캔 시 읽은 글자와 사진은 기기에서 처리합니다. 사진의 내용을 온라인 OCR 서비스로 전송하지 않습니다. 웹에서 이용자가 저장을 선택한 사진은 기록 보관을 위해 Supabase에 전송됩니다.</p>
      </Section>

      <Section title="3. 온라인 번역·제품 검색">
        <p>온라인 기능을 사용하지 않아도 사진을 직접 기록할 수 있습니다. 다음 정보만 요청 목적에 맞게 전달하며 사진 전체나 스캔 원문 전체를 번역·검색 서비스로 보내지 않습니다.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>한국어 자동 번역</strong> · 자동 번역을 켠 경우 번역할 제품명, 용도, 쓰는 법 또는 확인된 공식 안내의 필요한 문구와 언어 정보를 Microsoft Azure Translator에 보냅니다. 직접 수정한 기록이나 사진은 자동 번역 요청에 포함하지 않습니다.</li>
          <li><strong>제품 검색</strong> · 자동 검색을 켜거나 이용자가 검색을 요청하면 제품명, 제품 바코드 또는 선택한 제품의 식별번호 등을 검색 대상에 맞게 전송합니다. 카카오 Daum 웹 검색, 식품의약품안전처 공개 데이터, Open Beauty Facts를 이용할 수 있으며 확인된 브랜드 공식 페이지의 공개 안내를 읽을 수 있습니다. Daum에는 바코드를 보내지 않습니다.</li>
          <li>개인정보로 보이는 문자열의 일부를 전송 전에 걸러냅니다. 검색창에도 개인 이름이나 연락처 등을 입력하지 말아 주세요. 제품 검색 및 번역 요청의 결과는 실제 제품 포장과 비교해 확인할 수 있습니다.</li>
        </ul>
        <p>번역·검색 설정을 꺼서 이후 자동 전송을 중단할 수 있습니다. 직접 검색을 하지 않고 사용할 수도 있습니다. 일부 온라인 자동 입력 기능은 사용할 수 없게 되지만 직접 기록과 로컬 저장 기능은 계속 사용할 수 있습니다.</p>
      </Section>

      <Section title="4. 처리위탁 및 국외 이전">
        <p>아래 운영 서비스에는 해당 기능에 필요한 범위에서 정보가 전송됩니다. 제품 검색 요청은 제품 정보 확인이 목적이며, 이용자의 사진이나 익명 계정 식별자를 제품 검색 제공처에 전달하지 않습니다. 외부 페이지를 직접 여는 경우 해당 사이트의 개인정보 처리방침이 적용됩니다.</p>
        <dl className="divide-y divide-line-subtle rounded-xl border border-line-subtle px-4">
          <div className="space-y-2 py-4">
            <dt className="font-bold text-foreground">Supabase Pte. Ltd.(싱가포르), Supabase, Inc.(미국) · 웹 데이터베이스, 사진 저장소, 익명 인증 및 선택적 설문</dt>
            <dd>이전 항목은 웹의 익명 식별자·세션 관련 정보, 저장한 기록·사진, 제출한 설문 및 서비스 운영 로그입니다. 프로젝트의 기본 저장 위치는 <strong>인도 뭄바이(ap-south-1)</strong>입니다. 웹 이용·저장·수정·의견 제출 때 암호화된 인터넷 연결을 통해 전송됩니다.</dd>
            <dd>서비스 이용에 필요한 기록 보관, 접근 권한 및 운영을 위해 처리하며 기록은 삭제 요청 또는 서비스 이용 목적 달성 시까지 보관합니다. 접속·서비스 지원 정보는 싱가포르, 미국 등 Supabase가 운영하는 국가에서 추가 처리될 수 있고, 로그·백업의 파기 주기는 아래 보관 기간을 따릅니다.</dd>
            <dd>연락처 privacy@supabase.com · <Reference href="https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq">데이터 이전 및 보관 안내</Reference></dd>
          </div>
          <div className="space-y-2 py-4">
            <dt className="font-bold text-foreground">Vercel Inc. · 웹 호스팅, 검색·번역 서버</dt>
            <dd>이전 항목은 IP 주소 등 웹·API 접속 정보, 기능 실행 정보 및 기능을 사용할 때 전달하는 제품 검색·번역 요청입니다. 검색·번역 서버 실행 지역은 대한민국 서울(icn1)로 설정되어 있으며, 글로벌 호스팅 및 보안·운영 지원 과정에서 미국 등 서비스 운영 지역에서 처리될 수 있습니다.</dd>
            <dd>웹 접속·온라인 기능 사용 시 암호화된 인터넷 연결로 전송되며 서비스 제공 및 안전한 운영에 사용합니다. 현재 Hobby 플랜의 조회 가능한 런타임 로그 보관 기간은 기본 1시간이며, 제공처의 보안·법적 의무에 따른 운영 기록 보관은 별도로 적용될 수 있습니다.</dd>
            <dd>연락처 privacy@vercel.com · <Reference href="https://vercel.com/legal/privacy-notice">개인정보 안내</Reference></dd>
          </div>
          <div className="space-y-2 py-4">
            <dt className="font-bold text-foreground">Microsoft Azure Translator · 선택적 텍스트 번역</dt>
            <dd>제품 포장 및 공식 안내에서 번역할 짧은 문구와 원문 언어를 자동 번역 요청 때 암호화된 인터넷 연결로 보냅니다. 글로벌 텍스트 번역 엔드포인트를 사용하며 서비스 운영 상황에 따라 처리되는 국가가 달라질 수 있습니다.</dd>
            <dd>Microsoft의 텍스트 번역 데이터 처리 설명에 따르면 번역할 내용을 처리 후 별도로 저장하지 않습니다. 서비스 운영과 보안에 필요한 기술적 정보는 제공처의 정책에 따릅니다.</dd>
            <dd><Reference href="https://privacy.microsoft.com/ko-kr/privacystatement">개인정보 문의 및 정책</Reference> · <Reference href="https://learn.microsoft.com/en-us/legal/cognitive-services/translator/data-privacy-security">번역 데이터 처리 안내</Reference></dd>
          </div>
          <div className="space-y-2 py-4">
            <dt className="font-bold text-foreground">제품 검색 제공처</dt>
            <dd>카카오 Daum(대한민국), 식품의약품안전처 공개 데이터(대한민국), Open Beauty Facts(Open Food Facts 협회, 프랑스 등 서비스 운영 지역)에 필요한 제품명·바코드·제품 식별번호를 검색 요청 시 인터넷 연결로 전달할 수 있습니다. 검색 제공처는 제품 정보를 돌려주고 운영 기록을 자체 정책에 따라 처리합니다.</dd>
            <dd><Reference href="https://privacy.kakao.com/policy?lang=ko">카카오 개인정보 정책</Reference> · <Reference href="https://www.mfds.go.kr/">식품의약품안전처</Reference> · <Reference href="https://world.openfoodfacts.org/privacy">Open Food Facts 개인정보 안내</Reference> (privacy@openfoodfacts.org)</dd>
          </div>
          <div className="space-y-2 py-4">
            <dt className="font-bold text-foreground">Google Gmail · 이메일 문의 처리</dt>
            <dd>이용자가 이메일로 문의하는 경우 발신 이메일과 문의 내용이 Google의 메일 서비스(미국 등 운영 지역)에서 처리됩니다. 문의 처리 목적으로 이용하며 처리 완료 후 필요한 자료를 삭제합니다. <Reference href="https://policies.google.com/privacy?hl=ko">Google 개인정보처리방침</Reference></dd>
          </div>
        </dl>
        <p>웹의 기본 저장 및 호스팅은 이용자가 요청하는 서비스를 제공하기 위해 필요한 위탁·보관이며, 국외 처리에 필요한 정보를 이 방침에서 안내합니다. 온라인 번역·제품 검색은 해당 기능을 사용하거나 켰을 때 이루어집니다. 웹 서버 저장을 원하지 않으면 저장 기능 사용을 중단하고 데이터를 삭제하거나 설치형 앱의 기기 저장 방식을 이용할 수 있습니다. 번역·검색 전송을 원하지 않으면 설정을 끄고 직접 기록을 이용할 수 있습니다. 이전 및 처리에 관한 문의·거부·삭제 요청은 <Contact />로 보내 주세요.</p>
        <p>현재 광고, 개인정보 판매, 이용자 간 공개 약장 및 광고 추적 기능은 운영하지 않습니다. 법령에 따른 요청 등 적법한 사유가 있거나 이용자가 직접 이미지 공유 대상을 선택하는 경우 외에는 개인 기록을 임의로 공개하지 않습니다.</p>
      </Section>

      <Section title="5. 보유 기간 및 파기 방법">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>사진·모약기록 및 기기 설정</strong> · 사용자가 직접 삭제하거나 서비스 제공 목적이 끝날 때까지 보관합니다. 기기 기록은 해당 저장소에서 제거하며 웹의 기록 삭제 시 관련 서버 기록과 사진 삭제를 요청합니다.</li>
          <li><strong>웹 익명 식별자 및 세션</strong> · 이용 중 기록에 대한 접근을 위해 유지합니다. 웹 기록 전체 및 익명 식별자 삭제가 필요한 경우 운영자에게 요청할 수 있습니다.</li>
          <li><strong>웹 설문</strong> · 의견 확인과 개선 분석 목적이 끝나면 원본 응답을 삭제하거나 개인을 식별할 수 없는 집계 정보만 남깁니다.</li>
          <li><strong>사용자 문의</strong> · 문의 및 권리 행사 처리가 끝나면 필요한 확인 자료와 문의 정보를 지체 없이 삭제합니다. 법령에 따른 보관 의무나 분쟁 대응에 필요한 보관은 해당 근거·기간에 따릅니다.</li>
          <li><strong>접속 기록 및 백업</strong> · 현재 Vercel Hobby 런타임 로그는 1시간, Supabase Free의 API·데이터베이스 로그는 공식 요금제 기준 1일 동안 조회할 수 있습니다. 운영 제공처가 별도 보안 기록과 백업을 유지하는 경우 해당 제공처의 계약상 보관·파기 주기 및 법정 보관 의무를 적용합니다. 삭제된 내용을 일상적인 서비스 제공 목적으로 다시 사용하지 않습니다.</li>
        </ul>
        <p>파기 대상은 전자적 기록과 파일을 삭제하는 방식으로 처리합니다. 요청 실패 등으로 삭제가 정상적으로 이루어지지 않았다면 아래 권리 행사 방법을 통해 다시 요청해 주세요. 법령에 따라 보존이 필요한 경우 목적 외 이용을 제한하고 보존 기간 종료 후 파기합니다.</p>
      </Section>

      <Section title="6. 사진 및 알림 권한과 광고">
        <p>이용자가 기록 화면에서 선택하는 제품 사진에 접근합니다. 카메라를 이용하는 경우 선택한 촬영 기능에 필요한 권한을 요청할 수 있습니다. 설치형 앱의 유통기한 알림은 알림을 켜고 기기에서 권한을 허용했을 때 예약하며, 잠금 화면에 제품명이나 건강 관련 내용을 표시하지 않도록 일반 알림 문구를 사용합니다.</p>
        <p>공유 기능은 생성한 PNG를 기기의 공유 기능에 전달합니다. 사진첩·파일 앱 또는 다른 앱에 저장·공유한 사본은 해당 위치에서 직접 관리할 수 있습니다. 권한은 기기의 앱 설정에서 변경할 수 있으며 거부 시 관련 촬영·저장·알림 기능이 제한될 수 있습니다.</p>
        <p>현재 위치, 연락처, 광고 식별자 등을 기록 기능을 위해 별도로 수집하도록 구현하지 않았습니다. 광고 추적을 위한 쿠키를 사용하지 않고, 필요한 익명 세션과 이용자 선택 설정을 해당 브라우저 또는 기기에 저장합니다.</p>
      </Section>

      <Section title="7. 이용자의 권리와 행사 방법">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>설치형 앱</strong> · 내 약장에서 기록을 수정·삭제할 수 있습니다. 마이페이지 → 알림 및 개인정보 설정 → 모든 기록과 설정 지우기를 선택하면 앱에 저장된 전체 기록·별명·설정 및 앱이 관리하는 알림을 삭제할 수 있습니다.</li>
          <li><strong>웹 서비스</strong> · 같은 브라우저에서 내 약장의 기록을 선택해 수정하거나 모약기록 삭제 버튼으로 해당 기록을 삭제할 수 있습니다. 별명은 마이페이지에서 지울 수 있습니다.</li>
          <li>개인정보 열람, 정정, 삭제, 처리정지, 동의 철회, 웹 전체 기록이나 익명 계정 식별자 삭제, 국외 이전 관련 문의는 <Contact />로 요청할 수 있습니다. 본인 또는 적법한 대리인의 요청인지 필요한 범위에서 확인한 후 관계 법령이 정한 기한에 따라 처리합니다. 비밀번호나 인증 토큰, 환자 정보가 들어간 사진을 이메일에 첨부하지 마세요.</li>
        </ul>
        <p>권리를 행사할 때 편리하게 처리할 수 있도록 현재 웹 기록을 열 수 있는 브라우저에서 먼저 문의해 주세요. 브라우저 데이터 삭제는 서버 기록을 지우지 않으며, 기존 세션에 접근할 수 없으면 소유자 확인이 어려울 수 있습니다. 이미 공유한 외부 사본은 해당 저장·공유 대상에서 별도로 삭제해야 합니다.</p>
      </Section>

      <Section title="8. 안전성 확보 조치">
        <p>서버 통신에는 HTTPS 암호화 연결을 사용하며 웹 데이터베이스와 비공개 사진 저장소는 익명 인증 및 접근 권한 정책을 적용합니다. 웹 번역과 검색의 요청 형식을 제한하고, 요청에 필요한 문구만 처리하며 비밀 API 키는 서버 환경 설정에서 관리합니다. 설치형 앱에는 기록과 설정 삭제 기능과 백업 제외 설정을 적용하며, 제공처의 접근 제어 및 보안 기능을 활용합니다.</p>
      </Section>

      <Section title="9. 개인정보 보호책임자 및 피해 구제">
        <p>개인정보 보호책임자 및 운영자 · 박소정<br />문의 이메일 · <Contact /></p>
        <p>개인정보 관련 상담이나 권리 행사 등에 관해 문의할 수 있습니다. 외부 피해 구제와 신고가 필요한 경우 아래 기관을 이용할 수 있습니다.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>개인정보침해 신고센터 · <Reference href="https://privacy.kisa.or.kr/">privacy.kisa.or.kr</Reference> · 국번 없이 118</li>
          <li>개인정보분쟁조정위원회 · <Reference href="https://www.kopico.go.kr/">kopico.go.kr</Reference> · 1833-6972</li>
          <li>개인정보보호위원회 · <Reference href="https://www.pipc.go.kr/">pipc.go.kr</Reference></li>
        </ul>
      </Section>

      <Section title="10. 처리방침 변경">
        <p>서비스의 정보 처리 목적, 항목, 제공처, 저장 위치 또는 권리 행사 방법이 변경되는 경우 관련 내용을 이 페이지와 필요한 앱 화면에서 공개하고, 법령에 따라 필요한 고지 또는 동의 절차를 진행합니다.</p>
        <p>공개 및 시행일 · {effectiveDate}</p>
      </Section>
      <Link href="/mobile/support" prefetch={false} className="btn-secondary w-full">고객 지원 및 데이터 삭제 문의</Link>
    </main>
  );
}

export function MobileSupport() {
  return (
    <main className="app-screen space-y-5 break-keep">
      <h1 className="text-2xl font-bold">이게모약? 고객 지원</h1>
      <Section title="서비스 이용 및 문의">
        <p>약장에서 기록을 누르고 포장 사진을 선택해 주세요. 사진에서 읽은 정보와 번역을 실제 포장에 대조한 뒤 저장할 수 있습니다. 저장한 이름이나 용도로 기록을 다시 찾고 공유 카드를 만들 수 있습니다.</p>
        <p>운영자 박소정 · <Contact /></p>
      </Section>
      <Section title="제품 정보 확인">
        <p>자동 입력과 번역에는 오류가 있을 수 있습니다. 이 서비스는 제품 기록 및 정보 확인을 보조합니다. 의학적 진단, 치료, 복약 판단이나 용량 계산을 제공하지 않으며 약을 사용하기 전에 제품 설명서를 확인하고 의사 또는 약사에게 문의해 주세요.</p>
      </Section>
      <Section title="기록 및 개인정보 삭제">
        <p><strong>설치형 앱</strong> · 마이페이지 → 알림 및 개인정보 설정 → 모든 기록과 설정 지우기</p>
        <p><strong>웹</strong> · 내 약장 → 삭제할 제품의 모약기록 상세 → 모약기록 삭제. 전체 기록 또는 웹 익명 계정 식별자 삭제를 원하거나 접근할 수 없는 기록에 관한 문의는 아래 이메일로 요청해 주세요. 저장된 사진첩이나 외부 앱의 사본은 각 저장 위치에서 삭제할 수 있습니다.</p>
        <p>삭제 처리에는 본인 확인이 필요할 수 있습니다. 이메일에 인증 키나 민감한 건강 정보는 넣지 마세요.</p>
        <Contact />
      </Section>
      <Link href="/mobile/privacy" prefetch={false} className="btn-secondary w-full">개인정보 처리방침 보기</Link>
    </main>
  );
}
