# BizFlow ERP — Interview MVP Roadmap

> Status: **Active.** A 6–8 hour scoped version of BizFlow ERP. The long-term plan lives in [ROADMAP_FULL.md](ROADMAP_FULL.md).

**Goal:** a working, demoable full-stack app: **Next.js → Django REST API (JWT) → PostgreSQL**, where placing an order triggers a **Celery task via Redis** that sends a confirmation email visible in **Mailpit**.

---

## 1. What changed from the full plan, and why

| Area | Full plan | Interview MVP | Interview talking point |
|---|---|---|---|
| Where code runs | Django + Celery in Docker | Postgres, Redis, Mailpit in Docker; Django + Celery worker local (venv) | "Infrastructure is containerized; app processes run locally for fast debugging." |
| Celery on Windows | Linux container | Worker with `--pool=solo` | "Celery's prefork pool isn't supported on Windows, so dev uses solo; production runs in Linux containers." |
| User model | Email login + roles | `class User(AbstractUser): pass` | "Custom user before the first migration — swapping later is very hard." |
| Authorization | ADMIN/STAFF/PARTNER + tenants | Staff write products; authenticated users read; users see only their own orders | Basic ownership filtering; multi-tenancy is the next phase. |
| Frontend auth | Next.js BFF + httpOnly cookies | Tokens in `localStorage`, plain `fetch` | "localStorage is XSS-exposed; production moves to httpOnly cookies via a BFF (planned)." |
| Frontend libraries | shadcn, RHF, Zod, TanStack Query | Tailwind + plain fetch | Saves ~1.5 h; returns in the full plan. |
| Git | main / develop / many feature branches | main + `feature/interview-mvp`, one commit per approved step, PR to main at the end | Still a real PR workflow. |

---

## 2. Architecture

```mermaid
flowchart LR
    B[Next.js :3000<br/>login · products · orders] -->|fetch + Bearer JWT| D[Django + DRF :8000]
    D --> P[(PostgreSQL :5432<br/>Docker)]
    D -->|on_commit → .delay order_id| R[(Redis :6379<br/>Docker)]
    R --> W[Celery worker<br/>local, --pool=solo]
    W --> P
    W -->|SMTP :1025| M[Mailpit<br/>UI :8025]
```

**Flow:** user submits an order → Django, inside `transaction.atomic`, locks product rows, checks stock, saves order + items, decrements stock → `transaction.on_commit` enqueues `send_order_confirmation_email(order_id)` into Redis → API returns `201` immediately → worker picks up the task, reloads the order from PostgreSQL, sends the email (retrying with exponential backoff on SMTP failure) and marks `confirmation_sent_at` so it never sends twice.

---

## 3. Data model

```mermaid
erDiagram
    USER ||--o{ ORDER : places
    ORDER ||--|{ ORDER_ITEM : contains
    PRODUCT ||--o{ ORDER_ITEM : "ordered as"
    PRODUCT {
      bigint id PK
      string sku UK
      string name
      text description
      decimal price "CHECK >= 0"
      int stock_quantity "CHECK >= 0"
      bool is_active
      datetime created_at
    }
    ORDER {
      bigint id PK
      bigint user_id FK
      string status "PENDING|CONFIRMED|CANCELLED"
      decimal total
      datetime confirmation_sent_at "idempotency"
      datetime created_at
    }
    ORDER_ITEM {
      bigint id PK
      bigint order_id FK
      bigint product_id FK "PROTECT"
      int quantity "CHECK > 0"
      decimal unit_price "price snapshot"
    }
```

## 4. API

| Method & path | Access | Purpose |
|---|---|---|
| POST `/api/auth/token/` | Public | Login → access + refresh |
| POST `/api/auth/token/refresh/` | Public | New access token |
| GET `/api/auth/me/` | Authenticated | Current user |
| GET `/api/products/?search=&ordering=&page=` | Authenticated | List products |
| POST/PUT/PATCH/DELETE `/api/products/{id}/` | Staff | Product CRUD |
| GET `/api/orders/` · `/api/orders/{id}/` | Owner (staff sees all) | List / detail |
| POST `/api/orders/` | Authenticated | `{"items":[{"product":1,"quantity":2}]}` |
| GET `/api/docs/` | Public (dev) | Swagger (optional) |

## 5. Folder structure

```
bizflow-erp/
├── docker-compose.yml        # postgres, redis, mailpit
├── .env.example  .gitignore  README.md
├── docs/ROADMAP_FULL.md  docs/MVP_ROADMAP.md
├── backend/
│   ├── .venv/ (ignored)  manage.py  requirements.txt  pytest.ini  .env
│   ├── config/  settings.py  urls.py  celery.py  __init__.py
│   └── apps/
│       ├── accounts/  (User, /me)
│       ├── products/  (model, serializer, viewset, tests)
│       └── orders/    (models, serializers, services.py, tasks.py, views, tests)
└── frontend/src/
    ├── lib/api.ts
    ├── app/login/page.tsx
    ├── app/products/page.tsx
    └── app/orders/page.tsx
```

---

## 6. Steps (~7 hours)

| # | Step | Time | Learn | Done when | Commit |
|---|---|---|---|---|---|
| 0 | Prerequisites, repo, `.gitignore`, save roadmaps, GitHub remote, feature branch | 20 m | git init/remote/switch | Repo on GitHub, on `feature/interview-mvp` | `chore: initialize repository and save full roadmap` |
| 1 | Docker Compose: Postgres, Redis, Mailpit | 25 m | Containers, volumes, healthchecks | All healthy; Mailpit UI :8025 | `chore(docker): add postgres, redis and mailpit` |
| 2 | Django project + venv + env settings + custom User + migrate + admin | 50 m | Project vs app, env config, custom user | Admin login on Postgres | `feat(backend): scaffold django project with custom user` |
| 3 | Product model + constraints + admin | 25 m | Models, migrations, CheckConstraint | Negative price rejected by DB | `feat(products): add product model` |
| 4 | Product CRUD API (serializer, ModelViewSet, router, pagination, search) | 40 m | DRF request lifecycle | CRUD via browsable API / curl | `feat(products): add product crud api` |
| 5 | JWT (Simple JWT), `/me`, `IsStaffOrReadOnly`, CORS | 35 m | JWT, authN vs authZ, CORS | No token → 401; non-staff POST → 403 | `feat(auth): add jwt authentication and product permissions` |
| 6 | Orders: models, atomic `create_order` service, nested serializer, list/create API | 60 m | Transactions, row locks, N+1, service layer | Stock decremented, server total, foreign order → 404 | `feat(orders): add order creation and listing api` |
| 7 | Celery + `send_order_confirmation_email` (retries, backoff, idempotency, on_commit) | 50 m | Broker, worker, retries, idempotency | Email appears in Mailpit | `feat(orders): send order confirmation email with celery` |
| 8 | Backend tests (pytest-django) | 45 m | Fixtures, APIClient, mailoutbox | `pytest` green | `test: add product, order and celery task tests` |
| 9 | Next.js scaffold + `lib/api.ts` + login | 50 m | App Router, fetch + Bearer | Login → /products | `feat(frontend): scaffold next.js app with login` |
| 10 | Products page (list + create for staff) | 40 m | State, forms, errors | Products from Django | `feat(frontend): add products page` |
| 11 | Orders page (create + list) | 45 m | Controlled forms, POST JSON | UI order → Mailpit email | `feat(frontend): add orders page` |
| 12 | README, PR to `main`, merge, interview rehearsal | 30 m | PR workflow | PR merged, 2-minute demo | `docs: add readme with setup and architecture` |

### Cut order if behind
1. Swagger (Step 4 optional) → 2. Product create form in UI (use admin) → 3. Fewer tests (keep order-total + task-idempotency) → **never cut** Steps 6 and 7.

**Checkpoint:** Steps 0–8 alone = complete backend story (API + JWT + transactions + Celery + tests).
