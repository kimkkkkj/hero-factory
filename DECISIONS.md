# DECISIONS

판단이 필요했던 부분과 그 이유를 한 줄씩 기록합니다.

## 원본 / 범위
- 루트 원본은 `demo/`(생성 페이지 초기 시안 1개: service.html/css/js + 아이콘 24개 + 이미지 3개)뿐이었다. 홈(home/main/index.html)·상점(store/store.html)·PPT는 없어서 지시서 2~6번 정리 내용을 기준으로 새로 만들었다.
- 원본 `demo/`는 폴더 구조 그대로 `_legacy/demo/`로 옮겼고 내용은 손대지 않았다. `_legacy/`는 .gitignore로 제외.
- 원본 이미지 `img/dog.PNG`(결과 하드코딩 이미지)와 `img/profile.jpg`(실존 인물로 보이는 프로필 사진)는 출처가 불분명해 커밋하지 않았다. 결과는 실제 API 결과로, 프로필은 닉네임 이니셜 아바타로 대체.
- 홈·로그인의 캐릭터/이펙트 애니메이션은 Freepik 무료 벡터를 가공해 썼다. 원본(EPS·AI, 46MB)은 git 대신 로컬 `data/asset-sources/`(gitignore)에 두고, 어느 원본이 어느 파일이 됐는지와 출처는 `docs/ASSET_CREDITS.md`에 정리했다.
- 원본 로고 `img/logo.png`(흰색 "HERO" 워드마크)는 PNG를 그대로 쓰지 않고 지시서의 "H≡RO" 형태로 SVG를 새로 그렸다(해상도 독립, 색 토큰 적용 가능).
- 원본 툴바 아이콘(연필·지우개·되돌리기·다시실행·전체지우기)과 카카오·X·인스타 공유 아이콘은 팀 자작인지 확인할 수 없어 같은 의미의 인라인 SVG 아이콘으로 새로 그렸다. 원본의 "기본/active 두 장 교체" 동작은 CSS 상태(aria-pressed)로 재현.
- 원본 SNS 공유 버튼(카카오/X/인스타)은 각 SDK 키가 필요해 "공유 링크 복사"로 통합. X는 web intent 링크로 유지(키 불필요).
- 원본 좌측 사이드바(홈/카테2~5/인포/로그아웃)는 자리표시 이름이라 지시서의 헤더 모드 탭 구조로 대체하고, 홈·인포(가이드)·로그아웃 기능은 헤더로 옮겼다.
- 원본 캔버스는 어두운 모눈(#0F1014, 격자 #23252E 20px)에 흰 펜이었다. 지시서는 "흰 캔버스"를 요구해 흰 캔버스 + 옅은 모눈을 기본으로 하고, 원본 모눈 개념(격자 20px)은 유지했다. 모눈은 별도 레이어라 전송되는 스케치에는 포함되지 않는다.
- 원본 글자 수 카운터(0/300)는 그대로 유지(프롬프트 최대 300자, backend에서도 검증).
- 원본 로딩 애니메이션(cube-folding)과 결과 패널의 회전 그라데이션 테두리(twingklebox), 프롬프트 포커스 시 그라데이션 테두리는 CSS로 옮겼다.
- 사운드 생성은 범위에서 제외(최종 시안에 없고 Gemini로 생성 불가) → README "향후 계획".
- 소셜 로그인은 원본에 없어서 넣지 않았다.
- (2026-12-02) 스토어를 쓰지 않기로 해서 상품·리뷰·장바구니·주문·다운로드·구독·공지·문의를 프론트·백엔드·DB에서 모두 삭제했다. 회원 등급(FREE/SUBSCRIBER)도 없애고 생성 상한은 회원당 하나(`LIMIT_USER_DAILY`, 기본 5회)로 통일. 아직 배포 전이라 새 마이그레이션 대신 V1__init.sql을 직접 고쳤다. 아래 DB/backend 항목 중 상점·구독 관련 내용은 이 결정으로 무효.

## 환경
- 로컬 PC에 JDK 17이 없고 JDK 24/26만 있다. Gradle toolchain 17은 foojay resolver로 자동 내려받게 하고, Gradle 자체는 JDK 24(temurin)로 실행한다.
- start.spring.io가 더 이상 Boot 3.x를 생성하지 않아 Gradle wrapper만 가져오고 Spring Boot는 3.5.16(3.x 최신)으로 직접 고정. Gradle은 Boot 3.5와 검증된 8.14.3을 사용.
- 로컬 Python은 3.10/3.13만 있어 ai/.venv는 3.13으로 만든다. 코드는 3.11 문법 범위로 작성하고 Docker 이미지는 python:3.11-slim.
- 로컬에 Docker가 설치되어 있지 않아 compose 실행은 로컬에서 직접 검증할 수 없었다(PROGRESS.md에 기록).

## AI
- Gemini 모델 기본값(2026-12 공식 문서 확인): 이미지 `gemini-3.1-flash-image`(Stable, Nano Banana 2), 텍스트 `gemini-3.5-flash-lite`(Stable, 가장 저렴한 3.5 모델). 문서가 "Recommended"로 표시한 `gemini-nano-banana-2.1`은 Stable 표기가 없어 기본값에서 뺐고 설정(GEMINI_IMAGE_MODEL)으로 바꿀 수 있다.
- 원본 구조의 T5 번역 단계는 Gemini가 한국어 프롬프트를 직접 이해하므로 제거.
- ComfyUI+SDXL/AudioLDM/OpenPose는 GPU 서버가 필요해 1인 운영 불가 → 같은 FastAPI 자리에 provider 구조(mock/gemini) 서버를 둠.
- 기본 provider는 mock. 키가 없으면 gemini를 골라도 mock으로 떨어지고 /health에 그 사실을 표시.

## DB / backend
- `daily_usage`는 지시서의 "user_id 또는 ip" 대신 `(scope_type, scope_key, usage_date)`로 일반화해 회원(USER)·IP·사이트 전체(GLOBAL)·추천 호출(REC)을 한 테이블에서 센다. 상한 검사는 "상한 미만일 때만 +1" 조건부 UPDATE라 동시 요청에도 안전하다.
- `generations.options`(JSON) 컬럼 추가: 스프라이트 격자(cols/rows), 애니메이션 동작·프레임 수를 저장해 다시 열기·프레임 자르기에 쓴다.
- `reviews` 테이블 추가: 상품 상세의 "리뷰" 탭용. 구매자만 1회 작성. 상품 "문의" 탭은 `inquiries.product_id`로 처리.
- `orders.payment_key`, `subscriptions.amount`, `products.file_path/sales_count` 추가: 모의 결제 기록, 다운로드 파일, 인기순 정렬용.
- 생성 실패(ai 서버 장애·타임아웃 등)는 차감한 횟수를 돌려준다. 사용자가 서버 장애로 손해 보지 않게 하기 위함.
- IP당 하루 상한 기본값은 20회(데모 계정을 여러 방문자가 함께 쓰는 상황과 일반 회원 5회를 고려).
- 추천(Recommendation)도 비용이 드는 텍스트 호출이라 로그인 필요 + 회원당 하루 50회 상한.
- 생성 동시 처리는 2개, 대기열 50개(2GB 서버). 대기열이 가득 차면 즉시 FAILED + 환불.
- 비회원은 생성할 수 없으므로 "오래된 비회원 데이터" 대신 오래된 실패 기록(7일)·tmp 파일(24시간)·지난 사용량 카운터(31일)를 새벽 4:30에 정리한다. 재시작으로 멈춘 작업은 시작 시 FAILED 처리.
- 상업 라이선스 가격은 개인 라이선스의 2배로 정했다(옵션 select에 가격 표시).
- 구독 회원은 "무제한 다운로드" 문구대로 판매 중인 상품을 구매 없이 내려받을 수 있다. 생성은 여전히 하루 상한(30회)을 따른다.
- 생성 결과 이미지는 `<img src>`로 바로 공개하지 않고, 인증 헤더가 필요한 API(`/api/generations/{id}/image`)로만 내려준다. 프론트는 blob으로 받아 표시한다. 상점 상품 이미지만 `/api/files/products/**`로 공개.
- 상품 썸네일은 첫 요청 때 WebP로 만들어 `cache/thumbs/`에 저장해 재사용(`?thumb=1`). WebP 인코더는 webp-imageio(네이티브)를 쓰고, 못 쓰는 환경이면 PNG로 자동 대체.
- 데모 계정은 비밀번호를 공개하지 않고 `POST /api/auth/demo`로만 로그인된다(일반회원과 같은 상한).
- 실 서비스용 `UserDetailsServiceAutoConfiguration`은 JWT만 쓰므로 제외.
- ai 서버 응답은 PNG 바이트 대신 JSON(`image_base64`, provider, model, 크기)으로 정했다. backend가 provider·모델 이름을 생성 기록에 함께 남길 수 있다.
- Gemini 호출은 SDK의 `client.models.generate_content`(response_modalities=["IMAGE"], image_config.aspect_ratio, seed)를 쓴다. 문서가 새로 소개한 Interactions API 대신 SDK에서 안정적으로 지원되는 방식을 택했고, 요청 형식은 pytest에서 가짜 클라이언트로 검증.
- 스프라이트/애니메이션 시트는 칸 구조를 프롬프트로 강하게 지시하고, 배경은 단색(#FF00FF) 또는 투명으로 요청. 프론트는 옵션의 cols/rows로 균등 분할한다.
- Mock 결과의 한글 문구를 그리기 위해 Docker 이미지에 fonts-nanum을 설치(없으면 ASCII만 표시). MOCK_FONT_PATH로 지정 가능.
- /health는 내부 키 없이 열어 두되 compose 내부 네트워크에서만 접근 가능(외부 포트 없음). /generate, /recommend는 X-Internal-Key 필수.
