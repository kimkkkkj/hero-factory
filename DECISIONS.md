# DECISIONS

판단이 필요했던 부분과 그 이유를 한 줄씩 기록합니다.

## 원본 / 범위
- 루트 원본은 `demo/`(생성 페이지 초기 시안 1개: service.html/css/js + 아이콘 24개 + 이미지 3개)뿐이었다. 홈(home/main/index.html)·상점(store/store.html)·PPT는 없어서 지시서 2~6번 정리 내용을 기준으로 새로 만들었다.
- 원본 `demo/`는 폴더 구조 그대로 `_legacy/demo/`로 옮겼고 내용은 손대지 않았다. `_legacy/`는 .gitignore로 제외.
- 원본 이미지 `img/dog.PNG`(결과 하드코딩 이미지)와 `img/profile.jpg`(실존 인물로 보이는 프로필 사진)는 출처가 불분명해 커밋하지 않았다. 결과는 실제 API 결과로, 프로필은 닉네임 이니셜 아바타로 대체.
- 원본 로고 `img/logo.png`(흰색 "HERO" 워드마크)는 PNG를 그대로 쓰지 않고 지시서의 "H≡RO" 형태로 SVG를 새로 그렸다(해상도 독립, 색 토큰 적용 가능).
- 원본 툴바 아이콘(연필·지우개·되돌리기·다시실행·전체지우기)과 카카오·X·인스타 공유 아이콘은 팀 자작인지 확인할 수 없어 같은 의미의 인라인 SVG 아이콘으로 새로 그렸다. 원본의 "기본/active 두 장 교체" 동작은 CSS 상태(aria-pressed)로 재현.
- 원본 SNS 공유 버튼(카카오/X/인스타)은 각 SDK 키가 필요해 "공유 링크 복사"로 통합. X는 web intent 링크로 유지(키 불필요).
- 원본 좌측 사이드바(홈/카테2~5/인포/로그아웃)는 자리표시 이름이라 지시서의 헤더 모드 탭 구조로 대체하고, 홈·인포(가이드)·로그아웃 기능은 헤더로 옮겼다.
- 원본 캔버스는 어두운 모눈(#0F1014, 격자 #23252E 20px)에 흰 펜이었다. 지시서는 "흰 캔버스"를 요구해 흰 캔버스 + 옅은 모눈을 기본으로 하고, 원본 모눈 개념(격자 20px)은 유지했다. 모눈은 별도 레이어라 전송되는 스케치에는 포함되지 않는다.
- 원본 글자 수 카운터(0/300)는 그대로 유지(프롬프트 최대 300자, backend에서도 검증).
- 원본 로딩 애니메이션(cube-folding)과 결과 패널의 회전 그라데이션 테두리(twingklebox), 프롬프트 포커스 시 그라데이션 테두리는 CSS로 옮겼다.
- 사운드 생성은 범위에서 제외(최종 시안에 없고 Gemini로 생성 불가) → README "향후 계획".
- 소셜 로그인은 원본에 없어서 넣지 않았다.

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
