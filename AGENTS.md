<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 이게모약? 디자인 하네스

- 시각 기준은 [확정한 9가지 선택](docs/design.md)과 [DESIGN.md](DESIGN.md)를 따른다. `apple-design`은 제스처와 전환을 검토할 때만 참고한다. 첫 적용 범위는 유통기한 달력이다.
- 달력 변경은 [검증 절차](docs/design-harness.md)에 따라 `npm run lint`, `npm run test:scan`, `npm run test:calendar`로 확인한다. 자동 검사와 실제 기기 검수 결과를 구분해 보고한다.
- OCR·제품명·용도 번역은 [CLAUDE.md](CLAUDE.md)의 현재 규칙을 따른다. 사진에서 읽은 후보를 확인하고 수정할 수 있어야 한다.
