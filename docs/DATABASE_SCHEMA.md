# Database Schema

```mermaid
erDiagram
    users ||--o{ prospects : owns
    users ||--o{ templates : owns
    users ||--o{ activities : owns
    users ||--o{ integration_keys : owns
    companies ||--o{ prospects : "company"
    prospects ||--o{ activities : "prospect"

    users {
        int id PK
        string email UK
        string password_hash
        datetime created_at
        int daily_outreach_limit
    }

    companies {
        int id PK
        int owner_id FK
        string name
        string domain
        string sector
        string notes
    }

    prospects {
        int id PK
        int owner_id FK
        int company_id FK
        string first_name
        string last_name
        string full_name
        string position
        string company_name
        string company_domain
        string sector
        string linkedin_url
        string email
        enum email_verification
        string custom_tags
        string custom_note
        enum status
        int queue_rank
        datetime last_contacted_at
        datetime added_at
        datetime updated_at
    }

    templates {
        int id PK
        int owner_id FK
        string title
        enum category
        text content
        datetime created_at
        datetime updated_at
    }

    activities {
        int id PK
        int owner_id FK
        int prospect_id FK
        enum type
        text detail
        datetime created_at
    }

    integration_keys {
        int id PK
        int owner_id FK
        string provider
        text encrypted_value
        bool is_active
        datetime created_at
    }
```

## Prospect Status

- `prospects` – New leads
- `outreach_queue` – Ready to contact
- `contacted` – Connection sent
- `connected` – Accepted connection
- `in_conversation` – Active discussion
- `qualified` / `unqualified` / `dead`

## Template Categories

- `linkedin_connect` – Connection request (300 chars)
- `linkedin_followup` – Follow-up message
- `email_initial` – Initial outreach
- `email_followup` – Email follow-up
