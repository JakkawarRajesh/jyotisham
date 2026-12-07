# Classical Hora (Jyotisham) — Architecture & Setup Requirements

## 1. System Architecture Overview

This project implements the **3-Tier Classical Hora (Jyotisham) Natal Astrology Specification** with a Next.js + Tailwind frontend, an Express + TypeScript backend API, MongoDB persistence, and an isolated Swiss Ephemeris Tier 1 microservice behind `IEphemerisProvider`.

```text
[ Client Layer: apps/web — Next.js (App Router) + React + Tailwind CSS + SVG Kundali Engine ]
                                         │
                                    REST / SSE
                                         ▼
[ Backend API Layer: apps/api — Node.js + Express + TypeScript ]
   ├── Geospatial & Time Normalization (Nominatim / Google Maps + geo-tz + Luxon)
   ├── Tier 2: Shastra Rule Engine (D1/D9/D10/D24/D7, Panchanga, Dashas, Shadbala, Ashtakavarga, Yogas)
   ├── Tier 3: Phalita Synthesis Layer (Strict JSON-grounded templates in EN/TE/HI + optional Gemini 4 Hydrogen)
   ├── Janma Patrika PDF Generator (pdfkit)
   └── Persistence Layer: MongoDB + Mongoose (ChartSnapshot, CalculationConfig, Reports)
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
| `apps/api` | **Express Backend**, Tier 2 Shastra Engine, Tier 3 Phalita Synthesis, PDF Export, MongoDB persistence | Node.js, Express, TypeScript, Mongoose, `@google/genai`, `geo-tz`, `luxon`, `pdfkit` |
| `apps/web` | **Frontend UI**, Interactive South/North Indian SVG Kundali charts, Chart Switcher, Dasha Explorer, Rule Inspector | Next.js (App Router), React, Tailwind CSS, `lucide-react` |

---

## 3. Prerequisites & What You Need to Provide

### A. Required Database (MongoDB Cluster)
1. **MongoDB Atlas Cluster** (Free M0 tier or dedicated cluster) or local MongoDB Community Server:
   - Create a database user with read/write access (e.g., `jyotisham_app`).
   - Whitelist your development machine's IP (or `0.0.0.0/0` for dev testing) in **Network Access**.
   - Copy your SRV connection string and place it in `apps/api/.env`:
     ```env
     MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/jyotisham?retryWrites=true&w=majority
     ```
   - **Collections automatically managed by Mongoose:**
     - `chartsnapshots` — Immutable `ChartSnapshot` documents indexed by `id`, `birthInput.birthDate`, and `createdAt`.
     - `phalitareports` — Grounded Life Blueprint reports linked to `chartId`, language (`en` | `te` | `hi`), and synthesis mode.

### B. Optional AI Synthesis Key (Tier 3 Enhanced Narrative)
- Tier 3 ships with **100% deterministic, zero-hallucination classical narrative templates** in **English, Telugu, and Hindi** that work with zero external API keys.
- To enable optional **Gemini Phalita Synthesis** (`gemini-4-hydrogen` via `@google/genai`, strictly grounded on the Tier 1/2 `ChartSnapshot` JSON), provide:
  ```env
  GEMINI_API_KEY=your_google_ai_studio_api_key
  ```

### C. Geospatial & Timezone Resolution
- **Default (Zero API key required):** Uses **OpenStreetMap Nominatim** for place geocoding and **offline `geo-tz` + `luxon`** for historical IANA timezone & DST offset lookups.
- **Optional:** Provide `GOOGLE_MAPS_API_KEY` in `apps/api/.env` if you want Google Places / Geocoding API as the primary geocoder.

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
