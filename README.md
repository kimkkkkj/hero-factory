# HERO FACTORY

스케치를 그리고 원하는 걸 적으면 게임용 이미지 리소스를 만들어 주는 웹 서비스입니다.
오브젝트, 스프라이트 시트, UI, 애니메이션 프레임 네 가지 모드가 있습니다.

![홈 화면](docs/screenshots/home.jpg)

## 생성 화면

![생성 화면](docs/screenshots/create.png)

- **왼쪽**: 모드(Object · Sprite Sheet · UI/UX · Animation)를 고르고, 최근 결과 10개를 바로 다시 엽니다. 나머지는 작업함에 있습니다.
- **가운데**: 무한 캔버스에 대략적인 모양을 그리고, 아래 입력창에 만들고 싶은 모습을 적은 뒤 생성합니다. 스케치나 설명 중 하나만 있어도 됩니다.
- **오른쪽**: 그림체 · 강도 · 시드와 브러시를 정합니다. Sprite Sheet는 칸 수, Animation은 동작과 장면 수가 추가로 나옵니다.
- **Animation**은 직전 Object 결과를 기준 캐릭터로 써서, 같은 캐릭터가 움직이는 장면을 만듭니다.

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
| `AI_PROVIDER` | ai | `mock` 또는 `gemini` |
| `GEMINI_API_KEY` | ai | `gemini`를 쓸 때만 필요 |

## 테스트

```bash
cd frontend && npm run lint && npm run build
cd backend && ./gradlew test
cd ai && pytest
```

## 기타

- 이미지 소스 출처는 [docs/ASSET_CREDITS.md](docs/ASSET_CREDITS.md)에 있습니다.
- 작업하면서 정한 것들은 [DECISIONS.md](DECISIONS.md)에 적어 두었습니다.
