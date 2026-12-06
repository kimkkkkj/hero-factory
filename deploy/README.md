# 배포 (kgjdev.com/herofactory)

pupoo · pixely 가 올라가 있는 Lightsail 서버에 같이 올린다. HTTPS 와 도메인은 pupoo 의 Caddy 가 맡고,
herofactory 는 자기 컨테이너 세 개만 띄운다.

```
브라우저 ──HTTPS──> pupoo web (Caddy :443)
                     └─ kgjdev.com/herofactory/... → /herofactory 를 떼고 herofactory-web:80 으로
                          herofactory-web (Caddy) ─┬─ /api → backend:8082 ── ai:8000
                                                   └─ 나머지 → 프론트 파일 (React, basename=/herofactory)
                          backend ── H2 파일 DB · 업로드 이미지 (도커 볼륨)
```

## 처음 한 번
```bash
cd ~ && git clone https://github.com/kimkkkkj/hero-factory.git
cd hero-factory/deploy
cp .env.example .env
openssl rand -base64 48   # → JWT_SECRET
openssl rand -hex 24      # → AI_INTERNAL_KEY
openssl rand -base64 18   # → ADMIN_PASSWORD (따로 적어 둘 것)
nano .env
```
- `AI_PROVIDER=mock` 이면 무료(가짜 결과). 실제 생성은 `AI_PROVIDER=gemini` + `GEMINI_API_KEY`.
- pupoo 저장소 `deploy/Caddyfile` 에 `/herofactory` 블록이 있어야 한다 (`cd ~/pupoo-pet-event-platform && git pull && cd deploy && docker compose up -d --build web`).

## 실행 · 업데이트
2GB 서버라 하나씩 빌드한다.
```bash
cd ~/hero-factory/deploy
git pull
docker compose build ai && docker compose build backend && docker compose build web
docker compose up -d && docker builder prune -f
docker compose logs -f --tail=100 backend   # "Started" 가 나오면 준비 완료
```

## 확인
1. `https://kgjdev.com/herofactory` 홍보 페이지, `/herofactory/create` 생성 화면
2. 새로고침(F5)해도 화면이 유지되는지
3. 회원가입 → 생성 → 작업함 · 마이페이지
4. pupoo · pixely 가 그대로 동작하는지

## 키 바꾸기
`.env` 를 고치고 `docker compose up -d ai backend`. `JWT_SECRET` 을 바꾸면 모두 다시 로그인해야 한다.

## 백업
```bash
docker compose stop backend
docker run --rm -v herofactory_data:/d -v herofactory_uploads:/u -v ~:/b alpine tar czf /b/herofactory_$(date +%F).tgz -C / d u
docker compose start backend
```
