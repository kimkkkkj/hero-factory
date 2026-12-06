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
  guide_done     BOOLEAN      NOT NULL DEFAULT FALSE COMMENT '생성 페이지 가이드 완료 여부',
  status         VARCHAR(16)  NOT NULL DEFAULT 'ACTIVE' COMMENT 'ACTIVE | SUSPENDED',
  created_at     DATETIME(6)  NOT NULL,
  last_login_at  DATETIME(6)  NULL     COMMENT '가장 최근 로그인',
  prev_login_at  DATETIME(6)  NULL     COMMENT '그 앞 로그인',
  notify_done    BOOLEAN      NOT NULL DEFAULT TRUE COMMENT '생성 완료 알림 받기',
  notify_failed  BOOLEAN      NOT NULL DEFAULT TRUE COMMENT '생성 실패 알림 받기',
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

-- 알림 (생성 완료·실패)
CREATE TABLE notifications (
  id         BIGINT       NOT NULL AUTO_INCREMENT,
  user_id    BIGINT       NOT NULL,
  type       VARCHAR(30)  NOT NULL COMMENT 'GENERATION_DONE | GENERATION_FAILED',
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
