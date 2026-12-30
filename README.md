# CloudWise — Service-Model & Cloud Cost Advisor

## 1. Project Overview

- **Project Name:** CloudWise
- **Student Name:** DEV SINGH
- **University Roll Number:** 2500320100430 (Section: CSE-14)
- **Problem Chosen:** Problem 2 — CloudWise (A service-model and cost advisor)
- **Summary:** CloudWise recommends cloud service/deployment models, compares monthly ABES Cloud costs, and simulates 24-hour elasticity.

---

## 2. System Parameters

All Page 1 system parameters and ABES Cloud rate card constants are centralized in a single config file: [`src/config/cloudwise.config.ts`](src/config/cloudwise.config.ts).

| Parameter | Value | Description |
| --- | --- | --- |
| `targetUtilisation` | `0.7` (70%) | Maximum target CPU/throughput utilisation per instance |
| `minInstances` | `1` | Minimum active instances provisioned at every hour |
| `scaleUpDelayHours` | `1` hour | Newly launched instances serve traffic only from the next hour |
| `daysPerMonth` | `30` days (`720` hrs) | Standard monthly billing duration |

Formula used: `instancesNeeded = max(minInstances, ceil(rps / (instanceCapacity * targetUtilisation)))`.

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](docs/architecture.svg)

PDF copy for submission upload: [`docs/architecture.pdf`](docs/architecture.pdf)

| Layer | Technology & Where It Runs | Service Model | Why This Service Model |
| --- | --- | --- | --- |
| **Frontend (UI)** | Next.js App Router (React + Tailwind CSS) served via **Vercel Edge Network** | **PaaS** (with Edge CDN) | Zero server management, automatic static asset caching, instant preview & production rollouts from GitHub. |
| **Backend (API)** | Next.js Route Handlers (`/health`, `/api/estimate`, `/api/scenarios`, `/api/ai-parse`) on **Vercel Serverless Functions** | **PaaS / FaaS (Serverless)** | Stateless execution that scales to zero when idle and scales horizontally on concurrent traffic spikes without OS patching. |
| **Database** | PostgreSQL (`scenarios` table with `JSONB`) hosted on **Neon Postgres** or **Supabase Postgres** | **PaaS / DBaaS** | Managed cloud relational database ensures zero local disk/memory state across serverless restarts and redeploys. |
| **Object Storage** | Not required (PDF scenario reports are generated client-side with `jspdf`) | — | Avoids extra storage buckets or egress overhead while delivering instant `.pdf` downloads. |
| **Source Control & Optional AI** | **GitHub** (public repo) + **Hugging Face Inference API** (`Qwen/Qwen2.5-7B-Instruct` with local NLP fallback) | **SaaS** | Turnkey Git hosting/CI triggers and card-free AI text-to-JSON inference without hosting custom ML models. |

---

## 4. Proof of Zero Cost

Every platform used runs strictly on an approved free tier:
- **Vercel Hobby Plan:** Free personal/non-commercial hosting (100 GB bandwidth, serverless functions scale to zero when idle).
- **Neon Free / Supabase Free PostgreSQL:** Free managed Postgres tier (no expiry on Neon Free; 500 MB storage on Supabase Free).
- **GitHub Free:** Public repository hosting at zero cost.
- **Hugging Face Inference (Optional AI):** Card-free free tier with local rule-based NLP fallback.

**Confirmation:** Zero credit or debit cards were entered on any platform, and no paid plan, trial upgrade, or pay-as-you-go billing was started.

---

## 5. Scaling to 800 Users

If all 800 students open CloudWise simultaneously:
1. **What happens & what fails first:**
   - Static pages and interactive cost/elasticity calculations run directly in each student's browser and Vercel's CDN, so UI rendering will not saturate the backend.
   - If all 800 students click **Save Scenario** (`POST /api/scenarios`) or load `/scenarios` at the exact same second, **the cloud PostgreSQL connection limit (free-tier connection pool)** is the first bottleneck—opening 800 concurrent raw TCP connections from cold-starting serverless functions could exhaust Postgres `max_connections`.
2. **How elasticity handles it:**
   - **Stateless Serverless Compute:** Vercel automatically spins up concurrent function instances in parallel to absorb the 800 HTTP requests without manual scaling.
   - **Database Connection Pooling & Statelessness:** Keeping `pg.Pool` small per instance (`max: 5`) and using Neon/Supabase's built-in **PgBouncer / pooled connection string** (`-pooler`) multiplexes 800 bursts over a small pool of backend DB connections while `CREATE TABLE IF NOT EXISTS` runs idempotently.

---

## 6. Setup and API

### Local Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/devsingh333/FCC-Project.git
   cd FCC-Project
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your environment variables:
   - `DATABASE_URL` — PostgreSQL connection string from Neon or Supabase (required for saving/sharing scenarios)
   - `HUGGINGFACE_API_KEY` — Optional free Hugging Face token for AI plain-English workload parsing
   - `NEXT_PUBLIC_SITE_URL` — Optional public URL
3. Run tests and start the development server:
   ```bash
   npm test
   npm run dev
   ```

### REST API Endpoints

| Method & Path | Description |
| --- | --- |
| `GET /health` & `GET /api/health` | Mandatory health probe returning `{ "roll_no": "2500320100430", "problem": 2, "commit": "<7-char-sha>" }`. |
| `POST /api/estimate` | Accepts workload JSON and returns full recommendation, 5-option monthly cost breakdown, elasticity simulation, mixed plan, and break-even analysis. |
| `GET /api/scenarios` | Lists saved scenarios from cloud PostgreSQL. |
| `POST /api/scenarios` | Validates and persists a scenario to PostgreSQL, returning its shareable `/scenario/{id}` path. |
| `GET /api/scenarios/[id]` | Fetches a saved scenario by ID (`404` if missing). |
| `DELETE /api/scenarios/[id]` | Deletes a saved scenario by ID. |
| `POST /api/ai-parse` | Optional AI bonus: converts plain-English workload description into structured workload JSON. |

#### Example `POST /api/estimate` Request
```json
{
  "name": "ABES College ERP",
  "users": 1800,
  "trafficCurve": [10, 8, 8, 8, 10, 15, 35, 95, 240, 260, 230, 210, 190, 220, 210, 185, 150, 90, 65, 50, 40, 30, 20, 12],
  "storageGb": 150,
  "dataOutGb": 180,
  "osControlNeeded": false,
  "dataOnCampus": true,
  "multiInstitution": false
}
```

#### Example `POST /api/estimate` Response (abbreviated)
```json
{
  "ok": true,
  "estimate": {
    "recommendation": {
      "serviceModel": "PaaS",
      "deploymentModel": "Hybrid",
      "matchedServiceRuleId": "SVC-3",
      "matchedDeploymentRuleId": "DEP-2"
    },
    "monthlyCosts": [
      { "id": "on-demand-iaas", "computeInr": 4680, "storageInr": 300, "transferInr": 900, "totalInr": 5880 },
      { "id": "reserved-iaas", "computeInr": 6912, "storageInr": 300, "transferInr": 900, "totalInr": 8112 },
      { "id": "paas", "computeInr": 6480, "storageInr": 300, "transferInr": 900, "totalInr": 7680 },
      { "id": "saas", "computeInr": 270000, "storageInr": 300, "transferInr": 900, "totalInr": 271200 },
      { "id": "on-premise", "computeInr": 9666.67, "storageInr": 300, "transferInr": 900, "totalInr": 10866.67 }
    ],
    "elasticity": {
      "peakInstances": 4,
      "overProvisioningWastePercent": 59.38,
      "moneySavedByScalingPerMonthInr": 6840,
      "slaBreachHours": [7, 8]
    }
  }
}
```

---

## 7. Important Links

- **Live Demo (Frontend):** _(Add your Vercel deployment URL here after deploying)_
- **Health Endpoint (`/health`):** _(Add `https://<your-vercel-domain>/health` here after deploying)_
- **GitHub Repository:** https://github.com/devsingh333/FCC-Project.git
- **Demo Video (2–3 min):** _(Add your unlisted YouTube or Google Drive link here)_

---

## 8. Declaration

This project (`CloudWise`, Problem 2) is my own individual work created for Fundamental Cloud Computing (25VA302). I understand every file, formula, and architectural choice and can explain and modify any part during the viva.

- **AI Tools Used & What For:** Antigravity AI coding assistant was used to help scaffold the Next.js TypeScript application, implement and test the calculation/simulation engine, build interactive SVG charts and UI components, and draft documentation. All parameters, rate card calculations, and deployment configurations were verified directly against the Problem 2 specification.
