# huddling-mvp

허들링 클럽 6회차 싸이클 1주차 과제 · **약 설명 카드(임시명)**

약이나 연고를 선물로 주고받을 때 이름과 쓰는 법이 말로만 전해져 나중에 사라지는 문제를, 카드 한 장으로 남겨 건네는 방식으로 풀어 보는 MVP 기획 문서예요.

| 문서 | 내용 |
| --- | --- |
| [docs/01_market.md](docs/01_market.md) | 시장조사: 기존 해결 방법과 직접 써 본 결과 |
| [docs/02_interview.md](docs/02_interview.md) | 인터뷰: 질문지와 Tally 폼 응답 9건 정리 (이름·연락처 없음) |
| [docs/03_domain-story.md](docs/03_domain-story.md) | 도메인 스토리: 지금 방식과 바뀐 방식 |
| [docs/04_prd.md](docs/04_prd.md) | PRD 1페이지 (초안) |

대화 인터뷰는 0건이고 폼 응답으로만 확인했어요. 숫자와 홍보 채널은 가정이에요.

## 요약 슬라이드

디스코드에 올린 1주차 요약 슬라이드 4장이에요.

| 1. 시장조사 | 2. 설문·인터뷰 |
| --- | --- |
| ![시장조사](docs/slides/slide-1.png) | ![설문·인터뷰](docs/slides/slide-2.png) |

| 3. 도메인 스토리 | 4. PRD 1페이지 |
| --- | --- |
| ![도메인 스토리](docs/slides/slide-3.png) | ![PRD 1페이지](docs/slides/slide-4.png) |

---

## 스타터 템플릿 사용법

허들링 클럽 6회차 사이클 "나만의 MVP 만들고 홍보하기"에서 쓰는 시작용 템플릿이에요.
Next.js(App Router, TypeScript)와 Tailwind CSS로 만들어져 있어요.

## 이렇게 써요

1. 이 템플릿으로 내 저장소를 만들고 컴퓨터에 내려받아요.
2. 폴더에서 처음 한 번만 필요한 프로그램을 설치해요.
   ```bash
   npm install
   ```
3. 개발 서버를 켜요.
   ```bash
   npm run dev
   ```
4. 브라우저에서 http://localhost:3000 을 열면 "나만의 MVP, 여기서 시작해요" 화면이 보여요.

## 폴더 안내

- `CLAUDE.md` — Claude가 작업 전에 읽는 규칙이에요. 아래 "내 서비스" 칸은 필요할 때 채워요.
- `docs/` — 1주차 문서 4개(시장조사, 인터뷰, 도메인 스토리, PRD)를 저장하는 곳이에요.
- `app/page.tsx` — 첫 화면이에요. 여기를 고치면 화면이 바로 바뀌어요.

## 주의

비밀 키(`.env`, API 키, 비밀번호)는 코드나 GitHub에 올리지 마세요.
