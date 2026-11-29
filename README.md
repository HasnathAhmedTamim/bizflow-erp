# BizFlow ERP

A small B2B ERP for **inventory and ordering**: staff manage a product catalogue; customers place orders that atomically reserve stock, and a background worker emails an order confirmation.

Built with **Django REST Framework · PostgreSQL · Celery + Redis · Next.js (TypeScript) · Tailwind CSS**.

## Features
- **JWT authentication** (access + refresh) with silent, single-flight token refresh in the frontend
- **Role-based access**: staff create/edit products and see all orders; customers see active products only and their own orders (other users' orders return 404)
- **Products**: CRUD, case-insensitive unique SKU, DB-level constraints, search, ordering, pagination
- **Orders**: multi-line orders created in **one database transaction** with row locks (`SELECT … FOR UPDATE`), stock validation, price snapshots and server-computed totals
- **Background email**: Celery task queued with `transaction.on_commit`, retries with exponential backoff, idempotent (never sends twice)
- **Tests**: 35 pytest tests covering auth, permissions, rollback, ownership, an N+1 guard and Celery retries

## Architecture
```
 Browser ── Next.js 16 (React 19, TypeScript) ── localhost:3000
    │  fetch + JWT (Authorization: Bearer …)
    ▼
 Django 5.2 + DRF ── 127.0.0.1:8000/api
    │                     │ on_commit → .delay(order_id)
    ▼                     ▼
 PostgreSQL 17        Redis 7 (broker) ──► Celery worker ──► SMTP ──► Mailpit (dev inbox :8025)
```

### Project structure
```
backend/
  config/            settings (env-driven), URLs, Celery app
  apps/core/         shared abstract models (TimeStampedModel)
  apps/accounts/     custom User, JWT endpoints, /me, IsStaffOrReadOnly
  apps/products/     Product model, serializer, viewset
  apps/orders/       Order/OrderItem, services.create_order (business logic), Celery tasks
  tests/             pytest suite
frontend/src/
  app/               routes only: thin pages with metadata (login, (dashboard)/…)
  features/          auth · dashboard · products · orders (API module + components per feature)
  components/ui/     reusable UI: Button, Table, Alert, Badge, FormField, Pagination, PageHeader
  components/layout/ AppHeader
  hooks/             useApiQuery (race-safe fetching), useDebouncedValue
  lib/               api-client (fetch + JWT refresh), api-errors (DRF error parsing), money (integer cents)
```

## Quick start

**Requirements:** Docker Desktop, Python 3.12, Node 20.9+.

```powershell
# 1. Services: Postgres (host port 5434), Redis, Mailpit
copy .env.example .env          # then set POSTGRES_PASSWORD and DJANGO_SECRET_KEY
docker compose up -d

# 2. Backend
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1     # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8000

# 3. Celery worker (new terminal, venv active, in backend/)
celery -A config worker -l info --pool=solo   # --pool=solo is required on Windows

# 4. Frontend (new terminal)
cd frontend
copy .env.example .env.local
npm install
npm run dev                      # http://localhost:3000
```

Generate a secret key: `python -c "import secrets; print(secrets.token_urlsafe(50))"`

| URL | Purpose |
|---|---|
| http://localhost:3000 | Frontend |
| http://127.0.0.1:8000/api/ | Browsable API |
| http://127.0.0.1:8000/admin/ | Django admin |
| http://localhost:8025 | Mailpit inbox (confirmation emails) |

## API

| Method | Endpoint | Who | Notes |
|---|---|---|---|
| POST | `/api/auth/token/` | anyone | `{username, password}` → `{access, refresh}` |
| POST | `/api/auth/token/refresh/` | anyone | `{refresh}` → `{access}` |
| GET | `/api/auth/me/` | authenticated | current user |
| GET | `/api/products/` | authenticated | `?search=` `?ordering=-price` `?page=`; staff can filter `?is_active=` |
| POST / PATCH / DELETE | `/api/products/{id}/` | staff | |
| GET | `/api/orders/` | authenticated | own orders; staff see all |
| POST | `/api/orders/` | authenticated | `{"items": [{"product": 1, "quantity": 2}]}` |
| GET | `/api/orders/{id}/` | owner or staff | 404 for other users |

## Tests
```powershell
cd backend
pytest            # 35 tests; uses a separate test_bizflow database
cd ../frontend
npm run lint
npm run build
```

## Design decisions
- **Service layer:** order creation lives in `apps/orders/services.py`, not in the view, so the same rules apply from views, admin, tasks and tests.
- **Concurrency:** product rows are locked with `select_for_update()` in id order (avoids deadlocks), stock is decremented with `F()` expressions, and a DB `CHECK (stock >= 0)` is the last line of defence.
- **Money:** `DecimalField` in the DB, decimals serialized as strings, integer cents in the frontend. No floats anywhere.
- **Price snapshot:** `OrderItem.unit_price` stores the price at order time, so later price changes don't rewrite history.
- **Email reliability:** `transaction.on_commit(..., robust=True)` (no email for rolled-back orders; a Redis outage doesn't fail the request), `autoretry_for` with backoff, an idempotency guard on `confirmation_sent_at` under a row lock, and `acks_late`.
- **Ownership:** non-staff querysets are filtered by user (orders) and by `is_active` (products), so hidden objects return 404, not 403.
- **Frontend data fetching:** one `useApiQuery` hook keys every request by its inputs and ignores stale responses, so a slow old search can't overwrite a newer one.

## Known limitations / next steps
- JWTs are stored in `localStorage` (readable by XSS). Production: httpOnly cookies via a BFF, plus CSRF protection.
- No order cancellation or status workflow, multi-tenancy, invoices, audit log or reports yet. See the [full roadmap](docs/ROADMAP_FULL.md).
- No CI pipeline or deployment yet (GitHub Actions and Docker images are planned).
- Email delivery is at-least-once with an idempotency guard; exactly-once would need a transactional outbox.

## Docs
- [Demo walkthrough](docs/DEMO.md)
- [MVP roadmap](docs/MVP_ROADMAP.md) · [Full roadmap](docs/ROADMAP_FULL.md)
