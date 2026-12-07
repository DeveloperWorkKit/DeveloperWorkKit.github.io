# AGENTS.md — DevWorKit Web

## 목표와 시작 절차
DevWorKit의 무료 IT 실무 생산성 웹사이트. GitHub Pages 정적 HTML/CSS/JS 유지. 유료 서버, API, 불필요한 프레임워크, 사용자 계정 의존성을 새로 도입하지 않는다.
- 작업 전 git status, 브랜치, HEAD, remote, 실제 소스와 docs/v2-audit.md 및 docs/v2.1-audit.md를 확인한다. 완료된 작업을 반복하지 않는다.
- 2026-12-03 사용자 지시: 웹은 main을 기본 개발·운영 브랜치로 사용하고 검증된 변경 단위마다 직접 정상 커밋/푸시하여 GitHub Pages 자동 배포한다. 매번 별도 배포 승인 또는 로컬 서버 실행을 요구하지 않는다. develop/v2.1의 검증된 작업을 운영 기준으로 승격한다. 최신 실제 HEAD 및 Actions 결과를 확인한다. v2.1의 e625229에서 정적 검사 및 Chromium 1280/360px 성공 (Actions 47034764924 / 47034764905). 실제 모바일 기기 및 모든 도구 기능 검증 완료를 의미하지 않는다.
- Desktop 소스는 별도 private 저장소 DeveloperWorkKit/DWK-Desktop-Source. 검증된 제품 상태는 해당 저장소 docs/PROGRESS.md 및 docs/CODEX_HANDOFF.md를 확인한다. public DWK-Releases의 실제 릴리스 및 자산이 없으면 다운로드 버튼을 활성화하지 않는다.

## 호환성과 디자인
- 기존 도구 13개 URL 및 기능 유지: /strget/, /counter/, /strcmp/, /markdown/, /fsee/, /coder/, /beautify/, /json/, /time/, /hash/, /qr/, /cron/, /color/. 기존 13개 guide 경로 유지.
- 통합 구조: /tools/, /programs/, /programs/pc-diagnostics/, /programs/pc-migration/, /programs/image-builder/, /programs/windows-toolkit/, /automation/, /changelog/, /guide/, /about/, /privacy/. 새 /guide/pc-memory-guide.html 유지.
- 운영 도구 22개는 화면과 탐색 메뉴에서 각 식별자를 사용한다. 도구 아래 사용법과 개별 가이드 링크, 가이드의 도구 복귀 링크를 함께 관리한다.
- 웹 도구 접근을 우선한다. 메뉴, 검색·분류, 키보드/포커스, 모바일 레이아웃, 다크모드의 동작을 보존한다. 신규 페이지 workspace.css/js와 공통 nav.css/js를 확인하고 기존 도구 CSS에 영향을 최소화한다.
- 기능에 맞는 실제 화면과 유용한 기술 문서를 제공한다. 예시 데이터·화면은 실제 결과와 구분하며 출시되지 않은 제품의 허위 다운로드·후기·검증을 만들지 않는다.
- Google 검증 HTML, Naver 확인 메타, ads.txt, AdSense 설정을 보존한다. 미출시 상세 페이지 noindex와 로컬 개발 환경에서 광고 로딩 제한 유지. canonical/description/OG/sitemap 및 내부 경로를 일관되게 관리한다. 검색 색인/광고 승인 보장 금지.

### 웹 도구 페이지 규격

- `/strcmp/`의 구조에 맞춰 `/tool-page.css`를 사용한다. 도구 페이지의 루트에는 `dwk-tool`과 카탈로그 분류에 해당하는 `data-tool-theme`을 지정한다. 본문 `page-wrapper`는 최대 1100px, 콘텐츠 최대 1060px, 좌우 내부 여백 20px, 위아래 바깥 여백 30px 및 40px다. Segoe UI를 포함한 시스템 글꼴을 사용한다.
- `.intro-header-row` 안에 `.tool-tag-badge`와 24px·800 굵기의 `.intro-title`을 함께 배치한다. `.intro-desc`와 `.guide-box`의 단계별 번호 목록에는 실제 입력과 버튼명을 쓴다. 입력과 결과를 자주 대조하는 도구는 두 카드로 두고, 좁은 화면에서는 입력부터 세로로 읽히게 한다. 계산기, 편집기, 파일·차트 도구에는 기능에 맞는 배치를 사용한다.
- `text`는 기존 파랑, `data`는 보라, `util`은 에메랄드 작업 스타일과 기존 카탈로그의 청록 배지를 따른다. FSEE의 내보내기, COLOR의 색상 및 인코딩·차이 표시처럼 기능별 색상은 해당 도구가 관리한다. 안내, 완료 및 오류의 색은 테마 강조색과 별도로 적용하고 상태 문구도 표시한다.
- `.seo-article-box`에서 실제 입력 예시와 지원 범위를 설명하고, `.faq-item`으로 질문과 답변을 묶고, `.guide-nav-banner`에서 도구의 기존 가이드를 연결한다. 모바일 가이드 버튼은 배너의 가용 너비를 채운다. `nav.css`와 `nav.js`는 공통 메뉴·푸터·테마 동작을 담당한다.
- 기존 URL, 식별자, DOM ID, 로컬 처리 및 보안 제한, 광고와 메타데이터를 유지한다. 신규 기능과 도구를 추가할 때 카탈로그와 가이드 경로를 연결한다. `scripts/check-browser.cjs`에서 1920·1440·1280·768·390·360px의 라이트·다크 화면과 영향을 받은 조작을 검증한다.
- 홈·웹 도구·가이드 및 상단 메뉴의 분류 순서는 텍스트 / 문서, 개발 / 데이터, 시스템 / 유틸리티로 맞춘다. 목록은 `catalog-grid.css`의 공통 열을 사용하고 검색 뒤에 남은 카드도 왼쪽부터 놓는다. 가이드 본문은 STRCMP 가이드 형식과 `guide-article.css`를 따른다.
- 실제 업무 자료 없이 시험할 수 있게 예시 불러오기를 제공한다. 예시는 기존 처리 경로를 사용하며 파일 기반 도구는 합성 목록·파일을 사용한다. 에디터 예시를 선택했을 때 이전 내용을 되돌릴 수 있게 한다.

## 보안과 데이터
- 도구 입력은 가능한 로컬 처리. 회사 자료·사용자 원본 로그·비밀정보를 저장소에 올리지 않는다. 외부 전송 및 브라우저 저장 범위를 정확히 안내한다.
- HTML/Markdown/Mermaid 미리보기 및 QR URL의 격리·검증을 약화하지 않는다. XSS, 외부 요청, 스토리지 예외, 큰 입력, worker 타임아웃 및 취소를 검토한다. CDN 의존성은 실제 보안/호환성 검토 없이 일괄 교체하지 않는다.
- JSON 큰 수 손실 방지, 정규식 빈 매칭, 문자열 Unicode, CRON OR/step/Sunday, KST 변환 등 기존 회귀 테스트를 보존한다. 신규 변경은 실제 테스트를 추가한다.
- 민감한 PC 정보나 업무 소스/설치 파일은 공개 웹에 포함하지 않는다. 제품 배포 자산은 승인된 DWK-Releases 링크로 제공하며 버전, 지원 환경, SHA-256, 알려진 문제, 권한 및 라이선스를 실제 상태에 맞게 표시한다.

## 검증 명령
Node 22 권장. 저장소 루트에서 실행.
```powershell
node scripts/check-site.cjs
node scripts/prepare-pages.cjs
npx.cmd --yes http-server . -a 127.0.0.1 -p 8081 -c-1
```
- check-site.cjs와 prepare-pages.cjs는 git ls-files 기반이므로 신규 파일을 테스트하려면 승인된 작업 파일을 먼저 스테이징한다. 사용자 미커밋 변경은 건드리지 않는다. _site는 생성물이며 소스/커밋 대상이 아니다.
- 브라우저 테스트 scripts/check-browser.cjs는 _site와 Playwright/Chromium 필요. CI의 .github/workflows/browser-validation.yml (Ubuntu 24.04, Playwright 고정 버전)을 기준으로 실행한다. 회사 PC에서는 설치·네트워크 정책 준수. UI 변경은 가능한 경우 푸시 전 브라우저 검사하고 main push 후 자동 검사 결과를 확인한다.
- 기존 13개 도구의 기능 및 URL, 신규 경로, PC/모바일 레이아웃, 검색, 다크모드, 메뉴, 미리보기 외부 요청 및 신규 가이드 동작을 확인. 변경된 부분의 회귀 테스트를 추가하고 미검증 사항은 기록한다.
- scripts/prepare-pages.cjs는 docs, scripts, tests 및 .md 파일을 배포에서 제외한다. main push는 자동 검증·배포를 유발한다. 변경 단위마다 정적 검사 및 Pages 준비를 확인하고, 배포 Actions의 성공 여부와 실제 사이트 반영 여부를 구분해 보고한다. 로컬 실행은 필요한 디버깅에만 사용한다.

## Git / 작업 종료
- 웹 main의 통상적인 기능·디자인·문서·오류 수정 및 GitHub Pages 운영 배포는 사용자 상시 승인 범위다. 검증 가능한 일관된 단위로 커밋/푸시하고 실패 시 원인을 수정하거나 정상 커밋으로 revert한다. 미완성·검증 실패·비밀정보를 공개하지 않는다. 대규모 변경은 별도 브랜치에서 검증 후 정상 병합할 수 있다. 이 승인은 웹에만 해당하며 Desktop main 병합, EXE/ZIP 공개, 유료 서비스, 계정/도메인 변경에는 적용하지 않는다. force push, reset --hard, clean -fd, 사용자 파일 삭제 금지. 충돌 시 로컬 변경을 보존.
- 가능한 작업은 직접 수정·검증·오류 해결 후 보고하며 사소한 단계마다 사용자가 테스트하게 하지 않는다. 실제 검증하지 않은 기능은 성공으로 표시하지 않는다.
- 변경 내용을 docs/v2.1-audit.md 또는 후속 버전 문서에 기록한다. 버전, 커밋, 실행 명령/결과, 미해결 문제와 다음 작업을 명시한다. 필요시 private Desktop 저장소의 통합 진행 문서와 동기화한다.
- 사용자에게 한국어로 변경 요약, 커밋, 검증/배포 상태와 실제 주소 https://developerworkkit.github.io/ 및 변경 페이지 링크를 전달한다. 회사 PC와 집 PC에서 GitHub Fetch/Pull로 이어서 개발할 수 있도록 정상 커밋을 남긴다. 아직 진행 중인 배포를 성공이라고 보고하지 않는다.
