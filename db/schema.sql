-- =====================================================================
-- HERO FACTORY schema (MySQL 8, H2 MySQL 모드 호환)
-- 이 파일은 backend/src/main/resources/db/migration/V1__init.sql 과 내용이 같습니다.
-- 변경할 때는 새 마이그레이션(V2__...)을 추가하고 이 파일도 함께 갱신하세요.
-- =====================================================================

-- 회원
CREATE TABLE users (
  id             BIGINT       NOT NULL AUTO_INCREMENT,
  email          VARCHAR(120) NOT NULL COMMENT '로그인 이메일',
  password_hash  VARCHAR(100) NOT NULL COMMENT 'BCrypt 해시',
  nickname       VARCHAR(30)  NOT NULL,
  role           VARCHAR(16)  NOT NULL DEFAULT 'USER' COMMENT 'USER | ADMIN',
  tier           VARCHAR(16)  NOT NULL DEFAULT 'FREE' COMMENT 'FREE | SUBSCRIBER',
  guide_done     BOOLEAN      NOT NULL DEFAULT FALSE COMMENT '생성 페이지 가이드 완료 여부',
  status         VARCHAR(16)  NOT NULL DEFAULT 'ACTIVE' COMMENT 'ACTIVE | SUSPENDED',
  created_at     DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uk_users_email UNIQUE (email)
);

-- AI 생성 요청과 결과
CREATE TABLE generations (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  user_id      BIGINT       NOT NULL,
  mode         VARCHAR(16)  NOT NULL COMMENT 'OBJECT | SPRITE | UI | ANIMATION',
  prompt       VARCHAR(500) NOT NULL,
  style        VARCHAR(40)  NULL COMMENT '스타일 프리셋 키',
  style_level  INT          NOT NULL DEFAULT 50 COMMENT '0~100',
  seed         BIGINT       NULL,
  options      VARCHAR(500) NULL COMMENT '모드별 옵션(JSON): grid, action, frames 등',
  sketch_path  VARCHAR(255) NULL,
  result_path  VARCHAR(255) NULL COMMENT '원본 PNG (저장소 상대 경로)',
  thumb_path   VARCHAR(255) NULL COMMENT '목록용 WebP 썸네일',
  provider     VARCHAR(40)  NULL COMMENT 'mock | gemini:<model>',
  status       VARCHAR(16)  NOT NULL COMMENT 'QUEUED | RUNNING | SUCCEEDED | FAILED',
  error        VARCHAR(500) NULL COMMENT '사용자에게 보여줄 한국어 실패 사유',
  duration_ms  INT          NULL,
  is_public    BOOLEAN      NOT NULL DEFAULT FALSE COMMENT '공유 링크 활성 여부',
  share_token  VARCHAR(40)  NULL,
  client_ip    VARCHAR(64)  NULL,
  created_at   DATETIME(6)  NOT NULL,
  completed_at DATETIME(6)  NULL,
  PRIMARY KEY (id),
  CONSTRAINT uk_generations_share UNIQUE (share_token),
  CONSTRAINT fk_generations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_generations_user_created ON generations (user_id, created_at);
CREATE INDEX idx_generations_created ON generations (created_at);

-- 상점 상품 (관리자 시드 + 회원 판매 등록)
CREATE TABLE products (
  id              BIGINT       NOT NULL AUTO_INCREMENT,
  seller_id       BIGINT       NOT NULL,
  generation_id   BIGINT       NULL COMMENT '내 작업함에서 등록한 경우 원본 생성 기록',
  title           VARCHAR(100) NOT NULL,
  summary         VARCHAR(200) NULL,
  description     TEXT         NULL,
  category        VARCHAR(16)  NOT NULL COMMENT 'CHARACTER | ANIMATION | UI | SPRITE | OBJECT',
  price           INT          NOT NULL COMMENT '판매가(원)',
  list_price      INT          NOT NULL COMMENT '정가(원)',
  license_options VARCHAR(100) NOT NULL DEFAULT 'PERSONAL,COMMERCIAL',
  file_size       VARCHAR(20)  NULL,
  version         VARCHAR(20)  NULL,
  released_at     DATE         NULL,
  badges          VARCHAR(60)  NULL COMMENT 'BEST,NEW,SALE,PREMIUM',
  status          VARCHAR(16)  NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING | ON | HIDDEN',
  file_path       VARCHAR(255) NULL COMMENT '구매자 다운로드 파일',
  view_count      INT          NOT NULL DEFAULT 0,
  sales_count     INT          NOT NULL DEFAULT 0,
  created_at      DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_products_seller FOREIGN KEY (seller_id) REFERENCES users (id),
  CONSTRAINT fk_products_generation FOREIGN KEY (generation_id) REFERENCES generations (id) ON DELETE SET NULL
);
CREATE INDEX idx_products_status_category ON products (status, category);

CREATE TABLE product_images (
  id         BIGINT       NOT NULL AUTO_INCREMENT,
  product_id BIGINT       NOT NULL,
  path       VARCHAR(255) NOT NULL,
  sort_order INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
);

CREATE TABLE reviews (
  id         BIGINT       NOT NULL AUTO_INCREMENT,
  product_id BIGINT       NOT NULL,
  user_id    BIGINT       NOT NULL,
  rating     INT          NOT NULL COMMENT '1~5',
  content    VARCHAR(500) NOT NULL,
  created_at DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE cart_items (
  id         BIGINT      NOT NULL AUTO_INCREMENT,
  user_id    BIGINT      NOT NULL,
  product_id BIGINT      NOT NULL,
  license    VARCHAR(16) NOT NULL COMMENT 'PERSONAL | COMMERCIAL',
  quantity   INT         NOT NULL DEFAULT 1,
  created_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uk_cart_item UNIQUE (user_id, product_id, license),
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
);

-- 주문 (모의 결제)
CREATE TABLE orders (
  id             BIGINT      NOT NULL AUTO_INCREMENT,
  user_id        BIGINT      NOT NULL,
  order_no       VARCHAR(32) NOT NULL,
  total_amount   INT         NOT NULL,
  status         VARCHAR(16) NOT NULL COMMENT 'PENDING | PAID | CANCELLED',
  payment_method VARCHAR(20) NULL COMMENT 'MOCK',
  payment_key    VARCHAR(64) NULL,
  paid_at        DATETIME(6) NULL,
  created_at     DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uk_orders_no UNIQUE (order_no),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE order_items (
  id         BIGINT       NOT NULL AUTO_INCREMENT,
  order_id   BIGINT       NOT NULL,
  product_id BIGINT       NOT NULL,
  title      VARCHAR(100) NOT NULL COMMENT '주문 시점 상품명',
  license    VARCHAR(16)  NOT NULL,
  unit_price INT          NOT NULL,
  quantity   INT          NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (id)
);

CREATE TABLE downloads (
  id            BIGINT      NOT NULL AUTO_INCREMENT,
  user_id       BIGINT      NOT NULL,
  product_id    BIGINT      NOT NULL,
  order_item_id BIGINT      NULL COMMENT '구독 다운로드면 NULL',
  created_at    DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_downloads_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_downloads_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
);

-- 구독 (모의 결제)
CREATE TABLE subscriptions (
  id         BIGINT      NOT NULL AUTO_INCREMENT,
  user_id    BIGINT      NOT NULL,
  plan       VARCHAR(16) NOT NULL COMMENT 'MONTHLY | YEARLY',
  amount     INT         NOT NULL COMMENT '결제 금액(원)',
  started_at DATETIME(6) NOT NULL,
  ends_at    DATETIME(6) NOT NULL,
  status     VARCHAR(16) NOT NULL COMMENT 'ACTIVE | CANCELLED | EXPIRED',
  created_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_subscriptions_user ON subscriptions (user_id, status);

-- 공지사항
CREATE TABLE notices (
  id         BIGINT       NOT NULL AUTO_INCREMENT,
  title      VARCHAR(120) NOT NULL,
  content    TEXT         NOT NULL,
  pinned     BOOLEAN      NOT NULL DEFAULT FALSE,
  view_count INT          NOT NULL DEFAULT 0,
  created_at DATETIME(6)  NOT NULL,
  updated_at DATETIME(6)  NULL,
  PRIMARY KEY (id)
);

-- 1:1 문의 (product_id가 있으면 상품 문의)
CREATE TABLE inquiries (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  user_id     BIGINT       NOT NULL,
  product_id  BIGINT       NULL,
  title       VARCHAR(120) NOT NULL,
  content     TEXT         NOT NULL,
  status      VARCHAR(16)  NOT NULL DEFAULT 'WAITING' COMMENT 'WAITING | ANSWERED',
  answer      TEXT         NULL,
  answered_at DATETIME(6)  NULL,
  created_at  DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_inquiries_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_inquiries_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL
);

-- 알림 (생성 완료, 상품 승인, 문의 답변 등)
CREATE TABLE notifications (
  id         BIGINT       NOT NULL AUTO_INCREMENT,
  user_id    BIGINT       NOT NULL,
  type       VARCHAR(30)  NOT NULL COMMENT 'GENERATION_DONE | GENERATION_FAILED | PRODUCT_APPROVED | INQUIRY_ANSWERED | ORDER_PAID',
  message    VARCHAR(200) NOT NULL,
  link       VARCHAR(200) NULL,
  is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_notifications_user ON notifications (user_id, is_read);

-- 하루 생성 사용량 (scope_type: USER=회원 id, IP=요청 IP, GLOBAL=사이트 전체 'ALL')
CREATE TABLE daily_usage (
  id         BIGINT      NOT NULL AUTO_INCREMENT,
  scope_type VARCHAR(8)  NOT NULL,
  scope_key  VARCHAR(64) NOT NULL,
  usage_date DATE        NOT NULL,
  used_count INT         NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT uk_daily_usage UNIQUE (scope_type, scope_key, usage_date)
);
