<p align="center">
  <img src="public/logo.svg" width="96" alt="Expense Tracker MCP logo">
</p>

# Expense Tracker MCP Frontend

React + Vite + TypeScript landing page and private visual dashboard for the **Expense Tracker MCP** remote server.

## Live site

**Open the app:** <https://expense-tracker-mcp-frontend.vercel.app>

| Page | URL |
| --- | --- |
| Home | <https://expense-tracker-mcp-frontend.vercel.app/> |
| Dashboard | <https://expense-tracker-mcp-frontend.vercel.app/dashboard> |
| Backend MCP server | <https://expense-tracker-mcp-r84n.onrender.com> |
| MCP connector URL | `https://expense-tracker-mcp-r84n.onrender.com/mcp` |

Deployed on Vercel (free Hobby plan), backed by the Python MCP server on Render Free + Neon Free. The first request after 15 minutes idle can take up to about a minute while the free backend wakes.

- **Home page:** hero with the MCP connector URL and copy buttons, setup steps for web/desktop/phone, feature tour, and tap-to-copy prompts.
- **Dashboard:** sign in with GitHub, then view income, expenses, net saved, savings rate, a 6-month income-vs-spending chart, category donut (spending/income tabs), budget progress bars, smart insights, recent transactions, quick add, and monthly CSV export.
- **Income + expense tracking:** the backend MCP server stores both; this app visualizes them per selected currency (never summing across currencies).

## Stack

- React 19, Vite, TypeScript
- React Router for `/`, `/auth/callback`, `/dashboard`
- No UI framework, no CDN, no analytics, no third-party fonts — all styles and charts are local (CSS + inline SVG).

## Authentication flow

1. **Sign in with GitHub** opens the backend at `/dashboard/login?next=<this-app>/auth/callback`.
2. The backend runs the OAuth + PKCE flow and redirects back to `/auth/callback#token=<signed-session-token>`.
3. The token is stored in `localStorage` and sent as `Authorization: Bearer <token>` to `/api/dashboard/*` on the backend.
4. The backend verifies the signed 7-day session, applies the user's GitHub identity, and enforces Postgres row-level security for every read/write.

The backend only allows the configured frontend origins for login redirects and CORS; see `FRONTEND_URL` in the backend repo. Logging out clears the local token; the token also expires on the server after 7 days.

## Run locally

Requirements: Node 20+ and npm, plus the backend running locally (default `http://127.0.0.1:8765` from the backend repo's local dev setup).

```bash
npm install
npm run dev
```

Open **http://localhost:5173**.

The API base URL defaults to:

- `http://127.0.0.1:8765` when opened on `localhost` / `127.0.0.1`
- `https://expense-tracker-mcp-r84n.onrender.com` elsewhere

Override it with `VITE_API_BASE_URL` in `.env.local`:

```bash
VITE_API_BASE_URL=http://127.0.0.1:8765
```

### Backend settings for local frontend login

- Backend `AUTH_MODE=dev` automatically trusts `http://localhost:5173` and `http://127.0.0.1:5173` for login redirects and CORS.
- With `AUTH_MODE=github` set `FRONTEND_URL` on the backend to this frontend's URL, for example `https://expense-tracker-mcp-frontend.vercel.app`.

## Build and deploy on Vercel

```bash
npm run build     # type-check + production bundle in dist/
npm run preview   # preview the production build locally
```

`vercel.json` configures Vercel as a Vite project (`npm run build`, output `dist`) with SPA rewrites so `/dashboard` and `/auth/callback` resolve to `index.html`.

Vercel project settings:

- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variable (optional):** `VITE_API_BASE_URL=https://expense-tracker-mcp-r84n.onrender.com`

Then set the backend's `FRONTEND_URL` to the Vercel production URL (for example `https://expense-tracker-mcp-frontend.vercel.app`) so login redirects and CORS allow it. Preview deployment URLs are not automatically allowed; add them only if needed.

## Branch flow

- `feature/*` branches cut from `dev` — build and test locally.
- Feature merges into `dev` after checks pass.
- `dev` merges into `main` for releases; Vercel production auto-deploys `main`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server at http://localhost:5173 |
| `npm run build` | Type-check and build production bundle to `dist/` |
| `npm run typecheck` | Run TypeScript checks only |
| `npm run preview` | Serve the production build locally |

## Related repository

Backend MCP server, API, database migrations, and OAuth provider: <https://github.com/shivampandey777/expense_tracker_mcp>
