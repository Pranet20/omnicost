# OmniCost — Cloud & AI FinOps Dashboard

OmniCost is a solo-built, browser-based FinOps (Financial Operations) and LLMOps dashboard for exploring cloud resource costs, AI token consumption, budget thresholds and simulated operational events in one place.

**Project status:** Functional frontend prototype. Runs locally; no public deployment or production cloud integration is currently verified.

## What it does

- **Cost observability:** Track cumulative spend, hourly rates, resource status, provider budgets and cost-center allocation across synthetic cloud and LLM resources.
- **AI usage analytics:** Explore prompt, completion and cached token volumes, and model-level spending.
- **Resource exploration:** Search, filter and customize an AG Grid data table; switch to an interactive cloud and AI dependency map.
- **Cost planning:** Estimate prompt costs, simulate runaway agent/prompt loops and explore spending forecasts.
- **FinOps controls:** Inspect tagging coverage, rule-based savings recommendations, configurable alert rules, simulated remediation and a local audit trail.
- **Data portability:** Import supported CSV or JSON billing data and export CSV, JSON or a printable executive report.

## How it works

```mermaid
flowchart LR
    A[Synthetic billing dataset / CSV or JSON import] --> B[Zustand state]
    C[Web Worker: simulated telemetry ticks] --> B
    B --> D[Resource grid and topology]
    B --> E[Spend and token analytics]
    B --> F[Alerts, recommendations and local audit trail]
    G[Public exchange-rate API with fallback] --> B
```

The default dataset generator creates 5,000 synthetic billing records. A dedicated Web Worker generates telemetry updates off the UI thread, while Zustand manages application state. The browser renders grids, charts and topology views. User preferences and audit entries are stored locally.

This is a frontend demonstration, not a live billing or monitoring service. Provider accounts, vault entries, access roles, resource health, telemetry and remediation actions are simulated or client-side representations; they do not establish real credentials, authorization, tamper-proof audit logs or cloud-provider control. Do not enter production credentials or sensitive billing data. Currency conversion attempts to retrieve public exchange rates and falls back to built-in rates when unavailable.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| State and telemetry | Zustand, Web Workers |
| Data visualization | AG Grid, Chart.js, React Flow |
| Testing | Vitest, Playwright, Storybook |
| Delivery | GitHub Actions, Docker, Nginx |

## Getting started

Prerequisites: Git, Node.js 24 and npm. No cloud account or API key is required for the demo.

```bash
git clone https://github.com/Pranet20/omnicost.git
cd omnicost
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

### Production build

```bash
npm run build
npm run preview
```

The build performs TypeScript project checks and generates the static application in `dist/`.

### Tests and development checks

```bash
npm run test:unit
npx playwright install chromium
npm run test:e2e
npm run lint
npm run storybook
```

Playwright starts its own local Vite server on port 4173, so a separate development server is not required. On Linux CI images, use `npx playwright install --with-deps chromium` to install the browser and its system dependencies.

The unit suite covers resource state, simulated telemetry spikes, remediation/audit logging and currency formatting. The browser suite exercises the dashboard, resource search and sidebar navigation. The CI workflow installs dependencies from the lockfile, builds the app, runs the unit and browser suites, and verifies the Docker image build.

### Docker

With Docker running:

```bash
docker build -t omnicost:local .
docker run --rm -p 8080:80 omnicost:local
```

Open http://localhost:8080. The image builds static assets with Node.js and serves them through Nginx.

## Repository structure

```text
src/
  components/    Dashboard, analytics, cost planning, alerts and layout
  hooks/         Telemetry and client-side role helpers
  mocks/         Synthetic billing generator and mock API definitions
  store/         Zustand state and unit tests
  types/         Resource and telemetry types
  utils/         Data import/export and formatting helpers
  workers/       Background telemetry simulation
tests/           Playwright end-to-end tests
.github/         Continuous integration workflow
```

## Current limitations and future work

- Replace simulated billing and metrics with authenticated backend/provider integrations.
- Enforce access control and secure secret storage on the server.
- Persist and protect audit records outside the browser.
- Add deployment health checks, service monitoring and capacity/load testing when a real backend and deployment target exist.

These are proposed improvements, not implemented production guarantees.

## Author

Built independently by [Pranet Pallati](https://github.com/Pranet20).
