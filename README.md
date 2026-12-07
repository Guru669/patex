# PATEX Garments Management System

Full-stack manufacturing system for a men's trunks stitching unit. The Owner records client companies, orders, already-cut material receipts, inventory, stitching batches, per-dozen worker payments, bulk packing, dispatch and reports.

This is a working application with a Node.js/Express API, MongoDB persistence and a React dashboard. It is not a frontend prototype.

## What is in this folder

```
backend/     Express API, Mongoose models, tests
frontend/    React + Vite + Tailwind dashboard
docs/API.md  REST reference
docker-compose.yml   Local MongoDB
```

## Requirements

- Node.js 18+
- MongoDB 6+ (local install or Docker)
- npm

## Local installation

1. Start MongoDB, for example:

```bash
docker compose up -d
```

2. Configure the API. Copy `backend/.env.example` to `backend/.env` and set a long random `JWT_SECRET`. Do not commit real secrets.

```bash
cd backend
copy .env.example .env
npm install
npm run dev
```

3. Start the Owner dashboard:

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

4. Open `http://localhost:5173`. On first launch the Setup screen creates the **only** application user (Owner). The password is hashed with bcrypt and stored in MongoDB. There are no other login roles. Stitching workers are records, not users.

5. Optional starter **material types only** (no fake companies, orders or stock):

```bash
cd backend
npm run seed
```

Demo/sample business records are never created automatically.

## Typical Owner workflow

1. Add client companies in any locations you type (not a fixed city list).
2. Confirm an order for men's trunks with sizes and colours.
3. Record material receipts from the client's cutting section; confirm them to update stock.
4. Issue stitching batches to workers, then record completed / rejected pieces.
5. Pay stitching charges using the batch's saved rate and incomplete-dozen rule.
6. Pack eligible stitched stock, then dispatch packed stock.
7. Use Dashboard and Reports; export Excel/PDF or print challans.

## Stitching payment

One dozen = 12 pieces.

`Stitching charge = eligible dozens × rate per dozen`

The incomplete-dozen rule is explicit in Settings:

- `proportional` — leftover pieces are paid as a fraction of a dozen
- `whole_dozen_only` — leftover pieces are unpaid
- `round_up` — leftover pieces count as the next dozen

Historical charges keep the rate and rule that were saved on the batch.

## Tests

```bash
cd backend
npm test

cd frontend
npm test
```

## Backup and restore

```bash
mongodump --uri="mongodb://127.0.0.1:27017/patex_gms" --out=./backups/patex-$(date +%F)
mongorestore --uri="mongodb://127.0.0.1:27017/patex_gms" ./backups/patex-YYYY-MM-DD/patex_gms
```

Record your schedule in **Settings → Backup notes**.

## Environment

Backend: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_ORIGIN`, `UPLOAD_DIR`

Frontend: `VITE_API_URL` (defaults to `/api` and is proxied to port 8000 in development)
