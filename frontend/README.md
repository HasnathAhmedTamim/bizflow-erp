# BizFlow ERP: Frontend

Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS v4).

```powershell
copy .env.example .env.local   # NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
npm install
npm run dev                    # http://localhost:3000
npm run lint
npm run build
```

## Structure
| Path | Purpose |
|---|---|
| `src/app/` | Routes only: thin pages that set metadata and render a feature view |
| `src/features/<feature>/` | `api.ts` (typed endpoints) + the components for that feature |
| `src/components/ui/` | Reusable, feature-agnostic UI (Button, Table, Alert, Badge, FormField, Pagination, PageHeader) |
| `src/hooks/` | `useApiQuery` (race-safe fetching with reload), `useDebouncedValue` |
| `src/lib/api-client.ts` | Fetch wrapper: Bearer token, single-flight refresh on 401, `withQuery` |
| `src/lib/api-errors.ts` | `ApiError` + helpers that turn any DRF error shape into messages / field errors |
| `src/lib/money.ts` | Integer-cent math and currency formatting |

See the [root README](../README.md) for the full setup.
