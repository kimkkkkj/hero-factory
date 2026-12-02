# PROGRESS

## 원본 분석

원본은 `_legacy/demo/` 하나(생성 페이지 초기 시안)뿐이다. 홈·상점 시안과 발표 PPT는 **없음** → 지시서 2~6번 기준으로 구현.

| 원본 파일 | 화면 요소 | 새 구현 위치 | 상태 |
|---|---|---|---|
| demo/service.html `.header .logo` (img/logo.png) | 로고 | `frontend/src/components/Logo.jsx` (H≡RO SVG) | 예정 |
| demo/service.html `.profile` (profile.jpg, online-indicator, "이영지님이 접속하셨습니다.", "일반회원") | 프로필·접속 표시·등급 | `frontend/src/features/create/CreateHeader.jsx` (이니셜 아바타 + 온라인 점 + "OOO님 환영합니다" + 일반/구독회원) | 예정 |
| demo/service.html `.learn-more` "스토어로 이동하기" | 상점 이동 버튼 | CreateHeader "스토어" 링크 → `/store` | 예정 |
| demo/service.html `.button-38` 로그인/회원가입 | 인증 버튼 | CreateHeader(비로그인 시) → `/login`, `/signup` | 예정 |
| demo/service.html `.text-sidebar` 홈/카테2~5/인포/로그아웃 | 좌측 사이드바 | 헤더 모드 탭(Object·Sprite Sheet·UI/UX·Animation) + 홈 로고 링크 + ⓘ 가이드 + 로그아웃(프로필 메뉴) | 예정(구조 변경) |
| demo/service.html `#drawingCanvas` + service.js draw/start/stop | 드로잉 캔버스 | `frontend/src/features/create/canvas/DrawingCanvas.jsx` (Pointer Events: 마우스+터치) | 예정 |
| service.js drawGrid/initializeCanvas (20px 모눈) | 캔버스 모눈 | DrawingCanvas 배경 레이어(전송 이미지에 미포함) | 예정 |
| demo/service.html `.toolbar` 연필/지우개/되돌리기/다음으로/모두 지우기 + service.js undo/redo/clear, resetToolIcons(active 아이콘 교체) | 작업도구 | `features/create/canvas/ToolBar.jsx` (+ 굵기, 색상, 이미지 업로드) | 예정 |
| demo/service.html `.promtxt` "어떤이미지를 원하시나요?…" | 입력 안내 | `features/create/PromptPanel.jsx` 라벨 | 예정 |
| demo/service.html `#user-text` + `#charCount` 0/300 + service.js 글자수 세기 | 프롬프트 + 글자 수 | PromptPanel textarea(maxLength 300, 카운터, Tab 힌트 칩) | 예정 |
| service.css `#user-text:focus` gradientBorder | 포커스 그라데이션 테두리 | `features/create/create.css` `.prompt-box:focus-within` | 예정 |
| demo/service.html `.created_btn` "생성하기" + service.js setTimeout 가짜 로딩 | 생성 버튼 | PromptPanel "✦ 이미지 만들기" → `POST /api/generations` + 폴링 | 예정(가짜→실제 API) |
| demo/service.html `#loading-animation .cube-folding` | 생성 중 애니메이션 | `features/create/output/Loader.jsx` (cube-folding CSS) | 예정 |
| demo/service.html `#generated-image` (img/dog.PNG 하드코딩) | 결과 이미지 | `features/create/output/OutputPanel.jsx` (실제 결과 URL) | 예정(하드코딩 제거) |
| service.css `.twingklebox` borderRotate | 결과 패널 반짝 테두리 | create.css `.output-card` | 예정 |
| demo/service.html `.image-container > span` 안내 문구 | 빈 상태 | OutputPanel 빈/에러 상태 | 예정 |
| demo/service.html `.bottom-image-buttons` "공유하기로 내가 만든 캐릭터를 자랑해보세요." 저장하기 + 카카오/X/인스타 | 저장·공유(호버 노출) | OutputPanel 하단 액션: 다운로드, 공유 링크 복사, X 공유 | 예정 |
| service.js download-button (window.open) | 저장 | 실제 파일 다운로드(`/api/generations/{id}/file`) | 예정 |
| (없음 — 지시서) | 모드 탭, 가이드 9단계, 추천, 스타일/시드, 검증 모달, 상한 모달, 알림 벨 | `features/create/*`, `features/create/guide/*` | 예정 |
| (없음 — 지시서) | 공식 홈, 상점, 회원, 관리자, 공유 페이지 | `src/pages/home`, `store`, `auth`, `mypage`, `admin`, `share` | 예정 |
| img/dog.PNG, img/profile.jpg | 이미지 | 커밋하지 않음(출처 불명, DECISIONS 참고) | 제외 |
| icon/*.png 24개 | 툴바/사이드바/SNS 아이콘 | `frontend/src/components/Icon.jsx` 인라인 SVG로 재작성 | 예정(대체) |

### 원본 파일 목록 (이동 전 루트)
```
.idea/                (IDE 설정, 제자리 유지)
demo/reset.css
demo/service.css
demo/service.html
demo/service.js
demo/img/dog.PNG, logo.png, profile.jpg
demo/icon/clear(.png/_active), eraser(_active), home(_active), i, info, instargram, kakao, logout,
          pencil(_active), redo(_active), sample, sample1~4, sample_active, twitter, undo(_active)
```
- 발표자료 PPT: **PPT 없음** (루트·_legacy 어디에도 없음)
- HERO_PROMPT.md: 없음

## 진행 로그
- [x] 1. 원본 확인·_legacy 이동·git init·remote 설정
- [x] 2. 저장소 뼈대(.gitignore, .gitattributes, 문서)
- [x] 3. db: init.sql, schema.sql(= Flyway V1), seed.sql, erd.md
- [x] 4. backend: 회원/JWT/관리자·데모 시드, 생성(비동기)·사용량 제한·파일 저장, 상점·장바구니·주문(모의 결제)·구독·판매 등록, 공지·문의·알림, 관리자 API. `gradlew build` 테스트 14개 통과(H2, 가짜 AiClient)
- [x] 5. ai 서버: FastAPI + MockProvider(Pillow) + GeminiProvider(google-genai) + 모드별 프롬프트 템플릿 + 내부 키. pytest 20개 통과
- [x] 6. frontend 전체(생성 페이지·가이드 9단계·홈 눈동자·상점·모의결제·구독·판매 등록·마이페이지·관리자·공유). `npm run lint`, `npm run build` 통과
- [x] 7. Playwright E2E(로컬 H2 + ai mock): 38/39 PASS, 화면 캡처는 docs/screenshots/
- [x] 8. 스토어 전체 삭제(상품·장바구니·주문·구독·공지·문의·회원 등급). backend 테스트 10개 통과, frontend lint/build 통과

## 남은 일 (사용량 한도로 중단)
- [ ] 콘솔의 ERR_FILE_NOT_FOUND 4건 확인
- [ ] MySQL 로컬 검증: root 비밀번호를 몰라 `db/init.sql` 미실행 → `mysql -u root -p < db/init.sql` 후 bootRun 필요
- [ ] Dockerfile 3개, deploy/(docker-compose.yml, nginx-snippet.conf, .env.example), 루트 .env.example
- [ ] README(아키텍처 변경, 실행 방법, 환경변수 표, 배포 순서), docs 아키텍처 그림
- [ ] 원본 분석 표 상태 "예정" → "완료" 갱신
- [ ] Docker 미설치라 compose 로컬 검증 불가
