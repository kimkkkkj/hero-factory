# HERO FACTORY ERD

`db/schema.sql`(= Flyway `V1__init.sql`) 기준입니다.

```mermaid
erDiagram
    users ||--o{ generations : "만든다"
    users ||--o{ products : "판매한다(seller_id)"
    generations |o--o{ products : "상점 등록(generation_id)"
    products ||--o{ product_images : "이미지"
    products ||--o{ reviews : "리뷰"
    users ||--o{ reviews : "작성"
    users ||--o{ cart_items : "담는다"
    products ||--o{ cart_items : ""
    users ||--o{ orders : "주문"
    orders ||--|{ order_items : "포함"
    products ||--o{ order_items : ""
    users ||--o{ downloads : "내려받는다"
    products ||--o{ downloads : ""
    users ||--o{ subscriptions : "구독"
    users ||--o{ inquiries : "문의"
    products |o--o{ inquiries : "상품 문의"
    users ||--o{ notifications : "알림"

    users {
        BIGINT id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR nickname
        VARCHAR role "USER|ADMIN"
        VARCHAR tier "FREE|SUBSCRIBER"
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
    products {
        BIGINT id PK
        BIGINT seller_id FK
        BIGINT generation_id FK
        VARCHAR title
        VARCHAR summary
        TEXT description
        VARCHAR category
        INT price
        INT list_price
        VARCHAR license_options
        VARCHAR file_size
        VARCHAR version
        DATE released_at
        VARCHAR badges
        VARCHAR status "PENDING|ON|HIDDEN"
        VARCHAR file_path
        INT view_count
        INT sales_count
        DATETIME created_at
    }
    product_images {
        BIGINT id PK
        BIGINT product_id FK
        VARCHAR path
        INT sort_order
    }
    reviews {
        BIGINT id PK
        BIGINT product_id FK
        BIGINT user_id FK
        INT rating
        VARCHAR content
        DATETIME created_at
    }
    cart_items {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT product_id FK
        VARCHAR license
        INT quantity
        DATETIME created_at
    }
    orders {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR order_no UK
        INT total_amount
        VARCHAR status "PENDING|PAID|CANCELLED"
        VARCHAR payment_method
        VARCHAR payment_key
        DATETIME paid_at
        DATETIME created_at
    }
    order_items {
        BIGINT id PK
        BIGINT order_id FK
        BIGINT product_id FK
        VARCHAR title
        VARCHAR license
        INT unit_price
        INT quantity
    }
    downloads {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT product_id FK
        BIGINT order_item_id
        DATETIME created_at
    }
    subscriptions {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR plan "MONTHLY|YEARLY"
        INT amount
        DATETIME started_at
        DATETIME ends_at
        VARCHAR status "ACTIVE|CANCELLED|EXPIRED"
        DATETIME created_at
    }
    notices {
        BIGINT id PK
        VARCHAR title
        TEXT content
        BOOLEAN pinned
        INT view_count
        DATETIME created_at
        DATETIME updated_at
    }
    inquiries {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT product_id FK
        VARCHAR title
        TEXT content
        VARCHAR status "WAITING|ANSWERED"
        TEXT answer
        DATETIME answered_at
        DATETIME created_at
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
- 파일(원본 PNG, WebP 썸네일, 상품 이미지)은 DB에 넣지 않고 서버 디스크(`STORAGE_DIR`)에 저장하고 상대 경로만 기록합니다.
