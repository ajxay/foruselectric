# Frontend — Forus Electric Warehouse UI

React + TypeScript + Vite + Tailwind client for the assessment API.

## Quick start

```bash
cd frontend
npm install
npm run dev
```

- UI: http://localhost:5173  
- Dev proxy: `/api` → `http://localhost:4000` (start the backend first)

Demo login (seeded by the API): `demo@foruselectric.com` / `Password1`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Preview production build |
| `npm run lint` | Oxlint |

## Pages

- **Auth** — signup / login with validation errors and persisted session
- **Dashboard** — low-stock alerts
- **Products** — full CRUD
- **Orders** — multi-SKU fulfillment + audit log
- **Shipping** — rate/routing quote UI

## Environment

Optional production API origin:

```bash
# .env
VITE_API_URL=https://your-api.example.com
```

Leave unset in local dev to use the Vite proxy.

## Pair with backend

This app expects the Express API from `../backend` on port 4000 (or `VITE_API_URL`).
