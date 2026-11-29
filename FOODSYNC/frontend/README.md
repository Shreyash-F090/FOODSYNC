# Intelligent Food Resource Management System (IFRMS) — Frontend

## 1. Project Overview
A research-oriented React frontend for the **Intelligent Food Resource Management System**, integrating four interconnected modules:
1. **Predictive Food Preparation Engine** — Event management, portion-based preparation planning, ingredient procurement estimation, consumption feedback, and forecast evaluation (MAE/RMSE).
2. **Surplus and Demand Intelligence Engine** — Surplus food reporting with storage/allergen/packaging documentation, attachment upload UI, and structured recipient demand submission.
3. **Food Eligibility and Intelligent Redistribution Engine** — Human-in-the-loop food safety verification checklist, explainable constrained allocation matching, pickup timeline tracking, and stage-separated distribution confirmation.
4. **Food Impact and Research Simulation Engine** — Deterministic seeded policy simulation comparing 4 strategies (Fixed Baseline, FCFS, Nearest-Recipient, Proposed Equity-Aware Constrained Allocation) alongside research analytics.

## 2. Features
- Dual-mode architecture (**Mock Mode** & **API Mode**) switched solely via environment variables.
- Responsive collapsible dashboard layout with grouped navigation, tooltips, breadcrumbs, and mobile drawer.
- Role-aware UI routes for `ADMIN`, `DONOR`, `RECIPIENT`, and `VERIFIER`.
- End-to-end stateful workflows in Mock Mode: creating an event, reporting surplus, approving via human verification, confirming constrained allocation, updating collection timeline, and confirming beneficiary distribution all propagate consistently across KPIs and charts.
- Reproducible seeded simulation engine with CSV/JSON export and side-by-side saved run comparison.
- Reusable form validation (React Hook Form + Zod), sortable/filterable/paginated data tables, toasts, modals, and confirmation dialogs.

## 3. Technologies Used
- **React 18** + **Vite 5** (ES6+)
- **Tailwind CSS 3** (Custom IFRMS sustainability palette & DM Sans / Inter typography)
- **React Router DOM 6**
- **TanStack Query 5**
- **Axios**
- **React Hook Form** + **Zod**
- **Recharts**
- **Lucide React**
- **date-fns**
- **Vitest** + **React Testing Library**

## 4. Installation
```bash
cd frontend
npm install
cp .env.example .env
```

## 5. Local Development
```bash
npm run dev
```
The application runs by default at `http://localhost:5173`.

## 6. Mock Mode
Set `VITE_APP_MODE=mock` in `.env` (default).
- Uses `src/services/mock/mockStore.js` persisted to `localStorage` with controlled latency.
- Provides interconnected synthetic datasets across all modules.
- Click the **Reset Demo Data** button in the top navigation bar or Settings page at any time to restore the initial dataset.
- Clearly labels mock forecasts, demo heuristic scores, and illustrative simulations.

## 7. API Mode
Set `VITE_APP_MODE=api` and `VITE_API_URL=https://your-backend-host/api/v1` in `.env`.
- Every service module in `src/services/` automatically routes requests through the centralized Axios client (`src/services/api/apiClient.js`).
- No page component changes are required.

## 8. Environment Variables
See `.env.example`:
- `VITE_APP_MODE` — `mock` or `api`
- `VITE_API_URL` — External REST API base URL (never hardcoded in components)
- `VITE_API_TIMEOUT` — Axios timeout in ms (default `15000`)
- `VITE_APP_NAME` — Application title

## 9. Build & Test
```bash
npm run test       # Run Vitest + React Testing Library suite
npm run build      # Production Vite bundle into dist/
npm run preview    # Preview production bundle locally
```

## 10. Deployment to Vercel
1. Push the `frontend/` directory to a Git repository.
2. Import the project in Vercel, setting **Root Directory** to `frontend` and **Framework Preset** to `Vite`.
3. Configure environment variables in Vercel Project Settings (`VITE_APP_MODE`, `VITE_API_URL`, `VITE_API_TIMEOUT`).
4. `vercel.json` is preconfigured with SPA fallback rewrites (`/(.*) -> /index.html`) so deep links reload cleanly.

## 11. API Integration Guide
Consult [`API_INTEGRATION.md`](./API_INTEGRATION.md) for the complete REST API endpoint matrix, request/response envelopes, authentication headers, and backend constraint expectations.

## 12. Demo Accounts (Mock Mode)
| Role | Email | Password |
|---|---|---|
| Administrator | `admin@ifrms.demo` | `Admin@123` |
| Food Provider / Donor | `donor@ifrms.demo` | `Donor@123` |
| Recipient Organisation | `recipient@ifrms.demo` | `Recipient@123` |
| Food Safety Verifier | `verifier@ifrms.demo` | `Verifier@123` |

> **Security Note:** Frontend route protection (`ProtectedRoute.jsx`) is strictly a UI navigation layer. Production authentication and role-based authorization must be enforced by the backend REST API.

## 13. Project Structure
```text
frontend/
├── public/
├── src/
│   ├── __tests__/
│   ├── components/
│   │   ├── common/
│   │   ├── feedback/
│   │   ├── forms/
│   │   ├── tables/
│   │   └── ui/
│   ├── config/
│   ├── context/
│   ├── data/mock/
│   ├── features/
│   │   ├── allocation/
│   │   └── simulation/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   │   ├── allocation/
│   │   ├── analytics/
│   │   ├── auth/
│   │   ├── collection/
│   │   ├── dashboard/
│   │   ├── demand/
│   │   ├── distribution/
│   │   ├── events/
│   │   ├── ingredients/
│   │   ├── notifications/
│   │   ├── preparation/
│   │   ├── settings/
│   │   ├── simulation/
│   │   ├── surplus/
│   │   ├── users/
│   │   └── verification/
│   ├── routes/
│   ├── services/
│   │   ├── api/
│   │   └── mock/
│   ├── styles/
│   └── utils/
├── .env.example
├── API_INTEGRATION.md
├── README.md
├── package.json
├── tailwind.config.js
├── vercel.json
└── vite.config.js
```
