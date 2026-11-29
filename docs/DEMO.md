# BizFlow ERP: Demo Walkthrough (~7 min)

**Before starting:** `docker compose up -d`, Django on :8000, the Celery worker, and `npm run dev`.
Open four tabs: the app (:3000), Mailpit (:8025), Django admin, and a terminal with the worker log visible.

## 1. The pitch (30 s)
"A small B2B ERP: staff manage inventory, customers place orders. The interesting part is the order path:
one atomic transaction with row locking, then a reliable background email."

## 2. Auth and roles (1 min)
- Log in as **customer1**. The dashboard shows the role and counts.
- DevTools → Application → Local Storage: access and refresh tokens.
- Console: `localStorage.setItem("bizflow.access","garbage")` → F5 → Network shows `me 401 → refresh 200 → me 200`.
  "Expired tokens refresh silently, and parallel requests share one refresh call."

## 3. Products (1 min)
- Search "mouse" (one request, debounced), sort by price, paginate.
- The customer has no edit buttons and never sees inactive products. "The API enforces both: a PATCH gets 403, and an inactive product gets 404."
- Log in as **admin** → New product with SKU `lap-001` → "A product with this SKU already exists."
  "A test caught this: it used to be a 500, because DRF validated uniqueness before normalizing case."

## 4. Ordering, the core (2 min)
- customer1 → New order: Laptop ×1, Mouse ×2, Mouse ×1. The lines merge, and the estimated total is computed in integer cents.
- Office Chair ×6 → "only 5 in stock", and the button is disabled (client guard).
- **Race demo:** put HD Webcam ×8 in the cart, then lower CAM-001's stock to 2 in a terminal → Place order →
  "Insufficient stock… available 2." No order is created and stock is untouched.
  "The client check is UX; the server check runs under `SELECT … FOR UPDATE` inside one transaction."
- Place a valid order → success.

## 5. Background email (1 min)
- Worker log: `received → succeeded 'sent'`. Mailpit: "Order #N received" with the lines and total.
- "It's queued with `on_commit`, so there's no email for rolled-back orders. It retries with backoff and is idempotent via `confirmation_sent_at`."
- Optional: `docker compose stop mailpit`, place an order, watch `Retry in 1s… 2s…`, then `docker compose start mailpit` → delivered.

## 6. Code tour (1 min)
- `backend/apps/orders/services.py`: lock → validate everything → create with price snapshots → `F()` stock update.
- `frontend/src/`: thin routes in `app/`, feature modules in `features/`, a shared UI kit, and the `useApiQuery` hook.
- `backend/tests/`: `pytest` → 35 passed (rollback, 404 ownership, N+1 guard, Celery retries).

## 7. Trade-offs (30 s)
localStorage vs httpOnly cookies, at-least-once email vs an outbox, and what's next on the roadmap.

## Likely questions
| Question | Short answer |
|---|---|
| Two users buy the last item at once? | Row lock: the second request waits, then sees stock 0 and gets a 400. |
| Why a service layer? | Business rules are reusable from views, admin, tasks and tests, and the views stay thin. |
| Why 404, not 403, for other users' orders? | So we don't reveal that the resource exists. |
| What if Redis is down? | The order still commits (`robust=True` logs the error); a sweeper job could re-queue the email. |
| How do you avoid N+1 queries? | `select_related` + `prefetch_related`, and a test asserts the maximum query count. |
| How is the frontend organised? | Feature folders with their own API module and components; shared UI primitives; one fetch client with token refresh. |
| How would you deploy? | Docker images, Gunicorn, managed Postgres/Redis, env-based settings, and CI running pytest, lint and build. |
