-- HERO FACTORY 시드 데이터 안내
--
-- 상점 상품 시드는 상품 이미지 파일(PNG/WebP)을 디스크에 함께 만들어야 해서
-- backend의 com.herofactory.common.config.DataSeeder 가 첫 실행 때 자동으로 넣습니다.
--   - 관리자 계정(ADMIN_EMAIL / ADMIN_PASSWORD)
--   - 데모 계정(demo@herofactory.dev, 일반회원)
--   - 카테고리별 상품 7개씩(총 35개) + 이미지
--   - 공지사항 4개
--
-- 아래 공지는 SQL로만 다시 넣고 싶을 때 쓸 수 있는 예시입니다(이미 있으면 건너뜀).

INSERT INTO notices (title, content, pinned, view_count, created_at)
SELECT '히어로팩토리 쇼핑몰 오픈 안내',
       '상상만 하세요, 나머진 저희가! AI로 만든 게임 리소스를 사고팔 수 있는 쇼핑몰이 열렸습니다.',
       TRUE, 0, NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM notices WHERE title = '히어로팩토리 쇼핑몰 오픈 안내');

INSERT INTO notices (title, content, pinned, view_count, created_at)
SELECT '포트폴리오 데모 안내',
       '이 서비스는 포트폴리오 데모입니다. 결제와 구독은 모의 결제로 처리되며 실제로 청구되지 않습니다.',
       TRUE, 0, NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM notices WHERE title = '포트폴리오 데모 안내');
