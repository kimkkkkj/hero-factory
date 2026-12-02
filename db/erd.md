# HERO FACTORY ERD

`db/schema.sql`(= Flyway `V1__init.sql`) 기준입니다.

```mermaid
erDiagram
    users ||--o{ generations : "만든다"
    users ||--o{ notifications : "알림"

    users {
        BIGINT id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR nickname
        VARCHAR role "USER|ADMIN"
        BOOLEAN guide_done
        VARCHAR status "ACTIVE|SUSPENDED"
        DATETIME created_at
    }
    generations {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR mode "OBJECT|SPRITE|UI|ANIMATION"
        VARCHAR prompt
        VARCHAR style
        INT style_level
        BIGINT seed
        VARCHAR options "JSON"
        VARCHAR sketch_path
        VARCHAR result_path
        VARCHAR thumb_path
        VARCHAR provider
        VARCHAR status "QUEUED|RUNNING|SUCCEEDED|FAILED"
        VARCHAR error
        INT duration_ms
        BOOLEAN is_public
        VARCHAR share_token UK
        VARCHAR client_ip
        DATETIME created_at
        DATETIME completed_at
    }
    notifications {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR type
        VARCHAR message
        VARCHAR link
        BOOLEAN is_read
        DATETIME created_at
    }
    daily_usage {
        BIGINT id PK
        VARCHAR scope_type "USER|IP|GLOBAL"
        VARCHAR scope_key
        DATE usage_date
        INT used_count
    }
```

- `daily_usage`는 회원·IP·사이트 전체 상한을 한 테이블에서 `(scope_type, scope_key, usage_date)` 유니크 키로 셉니다.
- 파일(원본 PNG, WebP 썸네일)은 DB에 넣지 않고 서버 디스크(`STORAGE_DIR`)에 저장하고 상대 경로만 기록합니다.
