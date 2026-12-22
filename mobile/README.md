# 이게모약? 설치형 앱

기존 Next.js 화면 및 OCR·기록 로직을 재사용하는 iOS/Android 프로젝트다. 웹 앱과 함께 유지 관리하며 네이티브 앱에는 웹 빌드, OCR 리소스 및 이미지가 포함된다.

## 개발

프로젝트 루트에서 실행한다.

```sh
npm ci
npm ci --prefix mobile
npm run build --prefix mobile
npm run sync --prefix mobile
```

Capacitor 명령은 모바일 디렉터리에서도 실행할 수 있다.

```sh
cd mobile
npx cap sync
npx cap open ios
npx cap open android
```

iOS는 Xcode에서 App 프로젝트를 열고 시뮬레이터를 실행한다.
Android는 Android Studio, Gradle 호환 JDK와 대상 API 36 SDK를 설치한 환경에서 Android 프로젝트를 빌드한다. 공개 배포는 스토어 개발자 계정과 각각의 배포 서명이 필요하다.

기존 제품 검색·번역 API를 앱에서 호출하려면 공통 API origin 변경을 기존 서버에 반영해야 한다.
설치판 약장은 기기에 별도로 저장되며 기존 웹 약장에서 자동으로 이전하지 않는다.

- [심사 준비 및 체크리스트](store/심사-준비.md)
- [스토어 등록용 문구](store/스토어-소개.md)
- [App Store 아이콘](store/app-store-icon.png)
- [Google Play 아이콘](store/google-play-icon.png)
- [Google Play 대표 이미지](store/google-play-feature.png)
- [iOS 시뮬레이터 첫 실행 화면](store/ios-preview.png) · [약장 화면](store/ios-cabinet.png)
- [기능 검증 화면](store/previews/)

## 테스트 및 검증

```sh
npm run test:scan
node --experimental-strip-types --test tests/mobile-origin.test.mjs
cd mobile
../node_modules/.bin/tsc --noEmit -p tsconfig.json
npx vite preview --host 127.0.0.1 --port 3567
```

다른 터미널의 프로젝트 루트에서 `node mobile/tests/smoke.mjs`를 실행한다. Chrome 설치가 필요하다. 스모크 테스트는 앱 내 로컬 번들로 OCR, 기록 저장, 다시 찾기, 카드 확대, PNG 파일 생성, 데이터 삭제를 확인하며 외부 연결을 차단한다. OS의 공유 창과 알림 실수신은 실제 플랫폼 테스트로 확인한다.

2026-12-22 17:09 KST 검증 · Vite 번들 및 TypeScript 통과, Next.js 빌드 통과, OCR/검색/번역 단위 테스트 40개 및 앱 origin 테스트 3개 통과. iPhone 18 Pro 시뮬레이터 iOS 27.0 빌드·설치·시작 확인. Android SDK 미설치로 Android 앱 컴파일 및 실기기 검증은 남아 있다.
