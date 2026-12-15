# Classical Hora (Jyotisham) — Architecture & Setup Requirements

## 1. System Architecture Overview

This project implements the **3-Tier Classical Hora (Jyotisham) Natal Astrology Specification** with a Next.js + Tailwind frontend, an Express + TypeScript backend API, browser-only chart storage, and an isolated Swiss Ephemeris Tier 1 microservice behind `IEphemerisProvider`.

```text
[ Client Layer: apps/web — Next.js (App Router) + React + Tailwind CSS + SVG Kundali Engine ]
                                         │
                                    REST / SSE
                                         ▼
[ Backend API Layer: apps/api — Node.js + Express + TypeScript ]
   ├── Place and time resolution (GeoNames, optional map providers, geo-tz, Luxon)
   ├── Tier 2: Shastra Rule Engine (D1/D9/D10/D24/D7, Panchanga, Dashas, Shadbala, Ashtakavarga, Yogas)
   ├── Tier 3: Phalita readings in English, Hindi, Telugu and Sanskrit with optional Gemini phrasing
   ├── Janma Patrika PDF Generator (pdfkit)
   └── Transient Calculation State: in-memory chart/report cache only
                                         │
                              IEphemerisProvider (HTTP)
                                         ▼
[ Tier 1 Microservice (AGPL-isolated Swiss Ephemeris C Library) ]
   ├── Primary (Ready out-of-the-box on Windows/Linux/macOS): services/ganita-ts (Swiss Ephemeris WASM + local .se1 files)
   └── Optional Python Drop-In: services/ganita-py (Python 3.11+ FastAPI + pyswisseph)
```

---

## 2. Monorepo Layout

| Workspace / Folder | Role | Tech Stack |
|---|---|---|
| `packages/contracts` | Shared strict TypeScript types, `IEphemerisProvider`, validation schemas, canonical constants | TypeScript |
| `services/ganita-ts` | **Tier 1 Astronomical Microservice** (primary local & cross-platform runner using Swiss Ephemeris WASM + `.se1` files) | Node.js, Express, `sweph-wasm` |
| `services/ganita-py` | **Tier 1 Python Microservice** (drop-in FastAPI + `pyswisseph` service for Docker/Linux or MSVC environments) | Python 3.11+, FastAPI, `pyswisseph` |
| `apps/api` | **Express Backend**, Tier 2 Shastra Engine, Tier 3 Phalita Synthesis, PDF Export | Node.js, Express, TypeScript, `@google/genai`, `geo-tz`, `luxon`, `pdfkit` |
| `apps/web` | **Frontend UI**, Interactive South/North Indian SVG Kundali charts, Chart Switcher, Dasha Explorer, Rule Inspector | Next.js (App Router), React, Tailwind CSS, `lucide-react` |

---

## 3. Prerequisites & What You Need to Provide

### A. Local Chart Storage
- The browser stores saved charts in local storage. Reports can be exported as PDFs.
- The API holds up to 100 recent charts and their reports in memory until deletion, eviction, or restart. There is no time-based expiry.
- A database is not required for this project.

### B. Optional AI Synthesis Key (Tier 3 Enhanced Narrative)
- The global menu controls both the reading and the PDF. The download URL carries the active language even when reopening a saved chart. Tier 3 uses the corresponding deterministic English, Hindi, Telugu or Sanskrit templates and embeds the fonts needed by that report. No external translation or AI service is required.
- To enable optional **Gemini Phalita Synthesis** (`gemini-4-hydrogen` via `@google/genai`, strictly grounded on the Tier 1/2 `ChartSnapshot` JSON), provide:
  ```env
  GEMINI_API_KEY=your_google_ai_studio_api_key
  ```

### C. Geospatial & Timezone Resolution
- Birth details and Muhurtha use the same location field. Autocomplete calls the API with `local=1`, which searches the [bundled GeoNames index](apps/api/assets/places/README.md). The API keeps no search history.
- **Search online** explicitly requests a wider search. The API tries Google Maps if configured, then Nominatim, and uses `geo-tz` for the resulting coordinates. Multi-worker deployments need a shared rate-limiting proxy or private Nominatim service. Set `NOMINATIM_SEARCH_URL` to the search endpoint, or to an empty string to disable that fallback.
- Luxon checks the local date and time against the selected zone. For repeated times, the browser sends the chosen `utcOffsetMinutes`. Legacy requests without an offset use the earlier instant. Skipped wall times and contradictory offsets are rejected.

### D. Tier 1 Ephemeris Runtime Options
- **Default (`services/ganita-ts`):** Uses `sweph-wasm` (official Swiss Ephemeris C library compiled to WebAssembly with bundled `.se1` JPL ephemeris files). Runs immediately on Windows/macOS/Linux without needing Visual Studio C++ Build Tools.
- **Python `pyswisseph` (`services/ganita-py`):** Included with identical HTTP contracts (`/v1/ganita/positions`, `/v1/ganita/houses`, `/v1/ganita/sunrise-sunset`). Requires Microsoft C++ Build Tools on Windows (or Linux/Docker) to compile `pyswisseph` from source. Switchable in `apps/api/.env` via:
  ```env
  GANITA_SERVICE_URL=http://localhost:8001
  ```

---

## 4. Non-Negotiable Engineering Laws

1. **Strict 3-Tier Separation:** Tier 1 never returns signs/houses/interpretations; Tier 2 never embeds LLM prose; Tier 3 never alters or recalculates numbers.
2. **Zero-Hallucination Mandate:** Every sentence in Tier 3 attaches rule tags (`[Rule | BPHS Citation]`) traced to verified fields in `ChartSnapshot`.
3. **Reproducibility:** Every `ChartSnapshot` persists its `CalculationConfig` (`ayanamsa`, `nodeType`, `houseSystem`, `dashaYearDays`) and `julianDayUt`.
4. **Ethical & Non-Fatalistic Framing:** Charts for minors/newborns enforce developmental, cognitive, and supportive framing—never longevity, Balarishta, or fear-mongering predictions.
