-- HERO FACTORY - 데이터베이스와 전용 계정 생성 (MySQL 8)
-- 실행: mysql -u root -p < db/init.sql
-- 비밀번호는 로컬 개발용 예시입니다. 서버에서는 반드시 바꾸고 .env의 DB_PASSWORD와 맞춰 주세요.

CREATE DATABASE IF NOT EXISTS hero_factory
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_0900_ai_ci;

CREATE USER IF NOT EXISTS 'hero'@'localhost' IDENTIFIED BY 'hero_local_pw';
CREATE USER IF NOT EXISTS 'hero'@'%' IDENTIFIED BY 'hero_local_pw';

GRANT ALL PRIVILEGES ON hero_factory.* TO 'hero'@'localhost';
GRANT ALL PRIVILEGES ON hero_factory.* TO 'hero'@'%';
FLUSH PRIVILEGES;

-- 테이블은 backend 실행 시 Flyway(V1__init.sql = db/schema.sql)가 만듭니다.
