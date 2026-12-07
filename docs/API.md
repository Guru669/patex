# PATEX API

Base URL: `http://localhost:5000/api`

All routes except `/health`, `/auth/status`, `/auth/setup` and `/auth/login` require:

```
Authorization: Bearer <jwt>
```

The JWT is issued only to the single Owner account.

## Auth

| Method | Path | Description |
| --- | --- | --- |
| GET | `/auth/status` | `{ needsSetup: boolean }` |
| POST | `/auth/setup` | First Owner: `{ name, email, password }` |
| POST | `/auth/login` | `{ email, password }` → `{ token, owner }` |
| GET | `/auth/me` | Current Owner |
| PUT | `/auth/password` | `{ currentPassword, newPassword }` |

## Companies

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/companies` | Query: `q`, `country`, `state`, `district`, `city`, `area`, `status`, `page`, `limit` |
| GET | `/companies/locations` | Distinct location values from saved companies |
| POST | `/companies` | Creates `CMP-0001` style code |
| GET | `/companies/:id` | |
| PUT | `/companies/:id` | Edits details; does not rewrite past transactions |
| GET | `/companies/:id/summary` | Orders, production, receipts, outstanding |

## Orders, receipts, inventory, workers, stitching, packing, dispatch, payments

CRUD-style JSON endpoints:

- `GET/POST /orders`, `GET/PUT /orders/:id`, `POST /orders/:id/status`, `GET /orders/:id/print`
- `GET/POST /materials`, `PUT /materials/:id`
- `GET/POST /receipts`, `GET/PUT /receipts/:id`, `POST /receipts/:id/confirm`
- `GET /inventory`, `GET /inventory/balances`, `POST /inventory/adjust`
- `GET/POST /workers`, `PUT /workers/:id`, `GET /workers/:id/history`, `GET /workers/:id/ledger`, `GET /workers/:id/advance-balance`, `POST /workers/:id/advance`, `GET /workers/:id/payslip`
- `GET/POST /stitching`, `POST /stitching/:id/return`, `GET /stitching/:id/print`
- `GET /charges`, `GET /charges/:id/payslip`
- `GET/POST /packing`
- `GET/POST /dispatches`, `GET /dispatches/:id/challan`, `GET /dispatches/:id/share`
- `GET/POST /payments` (supports `advanceDeduction` and `netPaid` on stitching payouts)

Stitching charge formula is always:

`eligibleDozens(rule) × ratePerDozen`

Rules: `proportional`, `whole_dozen_only`, `round_up`.

## Dashboard, reports, settings

- `GET /dashboard`
- `GET /reports`
- `GET /reports/export.xlsx`
- `GET /reports/export.pdf`
- `GET /reports/period?period=daily|weekly|monthly`
- `GET/PUT /settings`
- `GET /audit-logs`

Report query filters: `from`, `to`, `company`, `order`, `worker`, `country`, `state`, `district`, `city`, `area`.
