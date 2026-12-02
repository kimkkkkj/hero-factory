# 이미지 소스 출처

홈과 로그인 화면의 캐릭터·이펙트 애니메이션은 Freepik(현재 Magnific)의 무료 벡터 소스를 가공해 만들었다.
원본(JPG·EPS·AI)은 용량이 커서 git 에 넣지 않고 로컬 `data/asset-sources/`(gitignore)에 폴더 이름 그대로 보관한다.
폴더 이름은 Freepik 상품 페이지 주소의 이름 부분과 같다.

## 사이트에서 쓰는 소스

| 사이트 파일 (`frontend/public/home/img/`) | 쓰는 곳 | 원본 폴더 / 사용 파일 | 원본 페이지 | 작가 |
| --- | --- | --- | --- | --- |
| `jump-dog.png`, `sheet-dog-jump.jpg`, `sheet-jump.png` | 스프라이트 스튜디오 · 모드 메뉴(스프라이트 시트) · 마지막 섹션 1P | `hand-drawn-animation-frames-element-collection/7948135.jpg` | 확인 필요 | 확인 필요 |
| `run-rabbit.png`, `sheet-rabbit.jpg` | 스프라이트 스튜디오 | `hand-drawn-animation-frames-element-collection/7951749.jpg` | 확인 필요 | 확인 필요 |
| `dance-bear.png` | 모드 메뉴(애니메이션) · 마지막 섹션 2P | `hand-drawn-animation-frames-element-collection (1)/7948129.jpg` | 확인 필요 | 확인 필요 |
| `fx-fire.png`, `sheet-fire.jpg` | 스프라이트 스튜디오 | `burning-blue-fire-d-animation-video-game-vector-cartoon-animation-sprite-sheet-with-sequence/73Z_2108.w032.n003.52B.p1.52.jpg` | [freepik.com/…_18355683.htm](https://www.freepik.com/free-vector/burning-blue-fire-d-animation-video-game-vector-cartoon-animation-sprite-sheet-with-sequence_18355683.htm) | 확인 필요 |

가공 내용: 원본 JPG 에서 배경을 지우고, 프레임을 같은 칸·같은 기준점(발밑 또는 그림자)에 맞춰 한 줄 스트립으로 다시 배치하고 축소했다. 그림 자체는 바꾸지 않았다.

## 받았지만 지금은 쓰지 않는 소스

- `cartoon-dog-animation-frames` (5348821) — 예전 걷는 강아지, 삭제됨
- `sprite-sheet-bear-ducking` (28257) — 예전 숙이는 곰, 삭제됨
- `sprite-sheet-punching-game-template` (20231) — 예전 펀치하는 곰, 삭제됨
- `water-splash-vfx-animation-cartoon-sprite-sheet` (2204_w030…) — 쓰지 않음

## 남은 일

- 표의 "확인 필요" 칸: Freepik 사이트가 자동 접속을 막아(403) 작가 이름과 hand-drawn 두 묶음의 페이지 주소를 확인하지 못했다.
  Freepik 계정의 다운로드 기록에서 각 상품 페이지를 열어 작가와 주소를 채운다.
- 무료 라이선스는 출처 표기가 조건이다. 각 상품 페이지의 라이선스 안내에 적힌 문구(보통 "Image by 작가 on Freepik" 형태)를
  확인한 뒤 사이트 하단 등 보이는 곳에 표기한다.
