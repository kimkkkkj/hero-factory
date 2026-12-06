# HERO FACTORY

스케치를 그리고 원하는 걸 적으면 게임용 이미지 리소스를 만들어 주는 웹 서비스입니다.
오브젝트, 스프라이트 시트, UI, 애니메이션 프레임 네 가지 모드가 있습니다.

**사이트**: https://kgjdev.com/herofactory (로그인 화면의 데모 계정으로 바로 써 볼 수 있습니다)

![홈 화면](docs/screenshots/home.jpg)

## 생성 화면

![생성 화면](docs/screenshots/create.png)

- **왼쪽**: 모드(Object · Sprite Sheet · UI/UX · Animation)를 고르고, 최근 결과 10개를 바로 다시 엽니다. 나머지는 작업함에 있습니다.
- **가운데**: 무한 캔버스에 대략적인 모양을 그리고, 아래 입력창에 만들고 싶은 모습을 적은 뒤 생성합니다. 스케치나 설명 중 하나만 있어도 됩니다.
- **오른쪽**: 그림체 · 강도 · 시드와 브러시를 정합니다. Sprite Sheet는 칸 수, Animation은 동작과 장면 수가 추가로 나옵니다.
- **Animation**은 직전 Object 결과를 기준 캐릭터로 써서, 같은 캐릭터가 움직이는 장면을 만듭니다.

## AI 생성

이미지는 Google **Gemini**로 만듭니다. 프론트는 백엔드만 부르고, 백엔드가 생성 요청을 큐에 넣은 뒤 ai 서버(FastAPI)를 부릅니다.

| 용도 | 모델 |
| --- | --- |
| 이미지 생성 | `gemini-3.1-flash-image` |
| 설명 추천(입력창의 '추천') | `gemini-3.5-flash-lite` |

- **프롬프트**: 모드마다 템플릿(`ai/app/prompts/*.txt`)이 있고, 여기에 사용자가 적은 설명, 그림체(`styles.json`), 강도를 채워 넣습니다. 템플릿은 코드 수정 없이 다듬을 수 있습니다.
- **스케치**: 캔버스 그림을 PNG로 함께 보내 모양 · 배치 참고로 씁니다. Animation은 스케치 대신 기준 캐릭터 결과 이미지를 보내 같은 캐릭터를 유지합니다.
- **비율 · 시드**: 모드와 칸 수에 맞춰 비율을 정하고(정사각 격자는 1:1, 한 줄 애니메이션은 4:1, UI는 4:3 등), 시드를 넘겨 같은 조건이면 비슷한 결과가 나오게 합니다.
- **하루 한도**: 회원 1명 10회 · IP 1개 10회 · 사이트 전체 30회. 실패한 생성은 횟수에서 빠집니다.
- 로컬에서는 기본값 `AI_PROVIDER=mock`이라 API 키 없이 가짜 이미지로 흐름을 확인할 수 있습니다.

## 마이페이지

카카오 계정 화면처럼 목록형으로 정리했습니다.

- 프로필 사진(가운데를 정사각형으로 잘라 저장), 닉네임 · 비밀번호 변경, 최근 로그인 시각, 회원 탈퇴(만든 리소스 파일까지 삭제)
- 오늘 남은 생성 횟수, 공유 중인 링크 관리(복사 · 끄기)
- 만든 결과 이미지를 ZIP 하나로 받기
- 알림 목록과 알림 받기 설정(완성 · 실패), 화면 테마, 생성 화면의 기본 그림체 · 강도

## 비밀번호 찾기

로그인 화면의 '비밀번호를 잊으셨나요?'에서 가입한 이메일로 재설정 링크를 받습니다. 메일 설정(`MAIL_PROVIDER`)이 없으면 기능이 꺼지고 링크도 보이지 않습니다. 배포 사이트는 지금 꺼 두었습니다.

- 가입 여부를 알려 주지 않습니다(가입되지 않은 이메일도 같은 안내).
- 같은 계정은 5분에 한 통 · 하루 3통, IP 하나는 하루 10번까지 요청할 수 있습니다. 데모 · 관리자 계정은 보내지 않습니다.
- 링크는 30분짜리 일회용이고, 새로 받으면 예전 링크는 못 씁니다. DB에는 토큰 원문 대신 SHA-256 값만 저장합니다.
- 로컬에서는 `MAIL_PROVIDER=log`로 켜면 메일 대신 링크가 백엔드 로그에 찍힙니다.

## 구성

| 폴더 | 내용 | 기술 |
| --- | --- | --- |
| `frontend` | 홈, 생성 페이지, 로그인/회원가입, 마이페이지, 관리자 | React 19, Vite |
| `backend` | 회원(JWT), 생성 요청·기록, 하루 사용량 제한, 관리자 API | Spring Boot 3, Java 17, JPA, Flyway |
| `ai` | 이미지 생성 서버 (`mock` 또는 `gemini`) | FastAPI, Python |
| `db` | 스키마, 초기 데이터, ERD | MySQL 8 (로컬은 H2) |

흐름은 `frontend → backend → ai` 순서입니다. 프론트는 백엔드만 부르고, 백엔드가 내부 키를 붙여 ai 서버를 부릅니다.

## 로컬에서 실행하기

**1. DB**

따로 설치할 필요 없습니다. `DB_URL`이 없으면 백엔드가 `backend/data/`에 H2 파일 DB를 만들고, 테이블은 Flyway가 만듭니다.
MySQL을 쓰려면 `db/init.sql`을 실행하고 `DB_URL` 등을 지정하세요.

**2. ai 서버** (기본값은 `mock`이라 API 키 없이 돌아갑니다)

```bash
cd ai
python -m venv .venv
.venv\Scripts\activate        # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

**3. 백엔드**

```bash
cd backend
./gradlew bootRun
```

**4. 프론트엔드**

```bash
cd frontend
npm install
npm run dev
```

http://localhost:5173/herofactory/ 로 접속합니다.

## 환경변수

로컬은 기본값으로 돌아가니 따로 설정하지 않아도 됩니다. 서버에 올릴 때 아래 값은 꼭 바꿔 주세요.

| 이름 | 쓰는 곳 | 설명 |
| --- | --- | --- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | backend | MySQL 접속 정보 (없으면 H2) |
| `JWT_SECRET` | backend | 로그인 토큰 서명 키 |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | backend | 처음 만들어지는 관리자 계정 |
| `AI_SERVER_URL` | backend | ai 서버 주소 (기본 `http://localhost:8000`) |
| `AI_INTERNAL_KEY` | backend, ai | 백엔드와 ai 서버가 같은 값을 써야 합니다 |
| `LIMIT_USER_DAILY` | backend | 회원 한 명의 하루 생성 횟수 (기본 5) |
| `LIMIT_IP_DAILY`, `LIMIT_GLOBAL_DAILY` | backend | IP 하나 · 사이트 전체의 하루 생성 횟수 |
| `MAIL_PROVIDER` | backend | 비밀번호 찾기 메일: `none`(기본, 끔) · `log`(로그에만) · `smtp` |
| `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` | backend | `smtp`일 때 보내는 계정(Gmail이면 앱 비밀번호). `MAIL_HOST` 기본 smtp.gmail.com |
| `PUBLIC_URL` | backend | 메일 속 링크의 사이트 주소 (예: `https://kgjdev.com/herofactory`) |
| `AI_PROVIDER` | ai | `mock` 또는 `gemini` |
| `GEMINI_API_KEY` | ai | `gemini`를 쓸 때만 필요 |
| `GEMINI_IMAGE_MODEL`, `GEMINI_TEXT_MODEL` | ai | 모델 이름 (위 표가 기본값) |

## 배포

Lightsail 서버 한 대에 Docker Compose로 올립니다(ai · backend · web 컨테이너 3개, DB는 H2 파일). 순서는 [deploy/README.md](deploy/README.md)에 있습니다.

## 테스트

```bash
cd frontend && npm run lint && npm run build
cd backend && ./gradlew test
cd ai && pytest
```

## 기타

- 이미지 소스 출처는 [docs/ASSET_CREDITS.md](docs/ASSET_CREDITS.md)에 있습니다.
- 작업하면서 정한 것들은 [DECISIONS.md](DECISIONS.md)에 적어 두었습니다.
