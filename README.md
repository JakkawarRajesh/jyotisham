# Jyotisha Shastram — Brihat Hora & Janma Panchanga

**Core Mission:** *Simplify Vedic Astrology (`Jyotisha Shastram`) so an everyday user can understand their birth chart, life timing, and natural strengths clearly—while keeping classical astronomical math (`Ganita`) and scriptural rules (`Shastra`) 100% intact.*

Unlike generic horoscope apps or pure AI chatbots that guess planetary degrees and mix superstition with scripture, this platform separates **astronomical measurement**, **classical rule evaluation**, and **human explanation** into three strict layers. Every single interpretation you see on screen traces directly back to exact degrees, mathematical thresholds, and classical references (*Brihat Parashara Hora Shastra*, *Brihat Jataka*, *Phaladeepika*).

---

## End-to-End Workflow (How Everything Connects)

```mermaid
flowchart TD
  U["1. User Input (Janma Vivara + Ganita Niyama)"] --> N["Tier 1 Normalizer (geo-tz + luxon: IANA historical offset, JD_UT, isMinor < 18)"]
  N --> G["Tier 1 Ganita Microservice (Swiss Ephemeris WASM / .se1 JPL tables)"]
  G -->|Raw Sidereal Longitudes, Speeds, Cusps, Sunrise/Sunset| S["Tier 2 Shastra Engine (apps/api/src/tier2)"]
  S --> P["Panchanga + Vargas (D1..D24) + Maitri + Shadbala + Ashtakavarga + Dashas + 12 Yogas"]
  P --> DB["MongoDB Persistence (ChartSnapshot + PhalitaReport)"]
  P --> T3["Tier 3 Phalita & Janma Patrika PDF (EN / TE / HI + Minor-Safe Filter + Optional Gemini)"]
  DB --> UI["Next.js Interactive Workspace (SVGs + Inspector Drawer + Dasha Explorer)"]
  T3 --> UI
```

### The Three-Tier Firewall (Why This Architecture Exists)

1. **Tier 1 · Ganita (`services/ganita-ts` / `services/ganita-py` + `apps/api/src/tier1`):**
   - **Why we need it:** Planetary astronomy requires sub-arcsecond orbital math (JPL ephemeris files + historical timezone/War Time/DST databases). JavaScript heuristics or LLMs cannot compute exact Nirayana longitudes, sunrise (`Suryodaya`), or Sripati house cusps reliably.
   - **What it does:** Takes normalized `BirthInput`, converts civil time to `Julian Day UT` via IANA timezone rules (`luxon`), and queries Swiss Ephemeris (`sweph-wasm`) for sidereal planetary longitudes, speeds, retrogrades, house cusps, and local sunrise/sunset.
2. **Tier 2 · Shastra (`apps/api/src/tier2`):**
   - **Why we need it:** Classical Jyotisha uses deterministic rules—either an aspect, dignity, cancellation, or Dasha period holds mathematically, or it does not.
   - **What it does:** Transforms raw coordinates into the complete `ChartSnapshot`: *Janma Panchanga*, 6 chart tables (`D1`, `D9`, `D10`, `D24`, `D7`, `Bhava Chalit`), `Panchadha Maitri` compound friendships, *Parashara Drishti*, 6-fold *Shadbala*, 337-bindu *Ashtakavarga*, 120-year *Vimshottari Dasha*, and 12 *Yoga / Dosha* evaluators with cancellation checks.
3. **Tier 3 · Phalita (`apps/api/src/tier3`):**
   - **Why we need it:** Raw astronomical tables and Sanskrit names overwhelm normal users. At the same time, commentary should never contradict the chart or scare parents/families with fatalistic claims.
   - **What it does:** Formats Tier 2 JSON into a 7-section blueprint in **English**, **Telugu (`తెలుగు`)**, or **Hindi (`हिन्दी`)**, attaches clickable `[Source | BPHS]` rule citations, enforces **Minor-Safe Developmental Mode** (`age < 18`), optionally polishes phrasing through grounded Gemini (`gemini-4-hydrogen`), and renders a printable **Janma Patrika PDF**.

---

## Step-by-Step Guide: Every Feature, Why We Need It & What Appears in the UI

### Step 1 — Birth Details (`Janma Vivara` Sidebar)

| UI Field | Why We Need It | What Happens Behind the Scenes |
|---|---|---|
| **Full Name** | Personalizes the saved snapshot, Phalita report, and Janma Patrika PDF header. | Validated (`1–100` chars) and saved in `ChartSnapshot.birthInput.fullName`. |
| **Birth Date** & **Birth Time (24h)** | The Earth rotates 1° every ~4 minutes. Even a few minutes can shift the *Lagna* (Ascendant) or Moon's *Nakshatra Pada*. | Combined with **Timezone (IANA)** using `luxon` to compute exact `UTC`, `Julian Day UT`, DST status, and age (`isMinor = ageYears < 18`). |
| **Birth Place** (search button) | Sunrise, horizon angle (*Lagna*), and historical timezone rules depend on exact earthly coordinates. | Calls `GET /api/v1/geocode?q=...` (Google Maps or OpenStreetMap Nominatim + `geo-tz`) to auto-fill Latitude, Longitude, and IANA timezone. |
| **Latitude** & **Longitude** | Defines your local eastern horizon (*Lagna*) and local sunrise/sunset (*Suryodaya*/*Suryastamaya*). High latitudes (`> ±66.5°`) can distort house cusps and trigger a UI caution banner. | Passed to Tier 1 `swe_houses_ex` and `swe_rise_trans`. |
| **Timezone (IANA)** | Standard UTC offsets fail for historical births (e.g., 1942–1945 Indian War Time or historical DST shifts). IANA zone IDs (`Asia/Kolkata`, `America/New_York`) encode historical clock changes accurately. | Preserved verbatim inside the snapshot (`utcOffsetMinutes`, `isDst`) for 100% reproducibility. |
| **Newborn Chart** preset | Lets you test child-chart handling immediately (`Baby Ananya`, `2025-11-12 04:18:00`). | Triggers `isMinor: true`, activating **Minor-Safe Developmental Mode** across Phalita and PDF export. |

> **What else is in the sidebar?** Every technical field displays an interactive **`i` InfoTip** popover (`InfoTip.tsx`) so unfamiliar terms can be understood inline on click or hover. Below the form, **Saved Kundalis** lists persisted MongoDB snapshots for one-click reload.

---

### Step 2 — Astronomical Rules (`Ganita Niyama` Configuration)

*Why expose these settings?* Indian astrology schools differ on a few base constants. Storing `CalculationConfig` inside every snapshot guarantees two astrologers (or the same user months later) get identical numbers.

- **Ayanamsha** (`LAHIRI` default, `RAMAN`, `KP`, `TRUE_CHITRA`):
  - *Significance:* Measures Earth's ~24° axial precession separating Western tropical signs from Vedic Nirayana sidereal stars. Lahiri (Chitra Paksha) is the Government of India / Rashtriya Panchanga standard.
- **Rahu–Ketu** (`TRUE` *Sphuta* vs `MEAN` *Madhyama*):
  - *Significance:* Lunar orbital nodes wobble slightly. *Sphuta (True)* tracks instantaneous astronomical position; *Madhyama (Mean)* smooths the wobble.
- **Bhava Paddhati** (`WHOLE_SIGN` *Rashi Samana*, `SRIPATI`, `EQUAL` *Bhava Samana*):
  - *Significance:* Determines how degrees map to the 12 life houses (*Bhavas*). Under *Rashi Samana*, 1 zodiac sign = 1 whole house; under *Sripati*, house boundaries follow quadrant trisected midpoints (`Sandhis`), causing *Bhava Chalita* to differ from *Rashi (D1)* for planets near sign borders.
- **Dasha Varsha** (`365.2425` *Saura* vs `360` *Savana*):
  - *Significance:* Sets whether 1 Vimshottari year equals 365.2425 Gregorian days (*Saura*, aligns directly with calendar birthdays) or 360 classical *Savana* days.
- **Rahu–Ketu 5th & 9th Drishti**:
  - *Significance:* Classical conventions vary on whether shadow nodes cast special trinal aspects (5th and 9th houses) alongside the universal 7th aspect. Checked on by default.

---

### Step 3 — Top Status Bar & Native Summary Strip

- **Header Status Indicators:**
  - **Ganita Status** (`Ganita: Online` / `Offline`): Confirms the isolated Tier 1 Swiss Ephemeris service (`:8001`) is responding.
  - **Persistence Status** (`MongoDB Connected` vs `Memory Store`): Shows whether charts are saved durably in MongoDB Atlas (`jyotisham` database) or temporarily in memory.
- **Native Header Strip:** Displays full name, optional **`Minor-Safe Developmental Mode`** badge (`#15803d`), exact civil date/time + IANA zone, place, **`JD_UT` + active Ayanamsha**, optional high-latitude warning, and the **`Janma Patrika PDF`** download button.

---

### Step 4 — Interactive Kundali Chart & Regional Styles

#### Three Chart Drawing Styles (`South` / `North` / `East`)
*Why offer all three?* Indians across regions learn to read only one visual geometry—trying to read an unfamiliar diagram feels like reading a flipped map even though the underlying planetary facts are identical.

| Style | Regional Tradition | How Signs & Houses Work |
|---|---|---|
| **South** | Tamil Nadu, Karnataka, Kerala, Andhra, Telangana | **Signs stay fixed** clockwise (`Meena` top-left → `Mesha` → …); **Houses (`B1..B12`) rotate** starting from the corner marked with a diagonal Lagna slash. |
| **North** | Hindi Belt, Gujarat, Maharashtra, Rajasthan, Punjab | **Houses stay fixed** (`1` is the top center diamond, running counter-clockwise `1..12`); **Sign numbers (`1..12`) rotate** inside each diamond. |
| **East** | West Bengal, Odisha, Mithila (Bihar), Assam | **Signs stay fixed counter-clockwise** around the outer rim starting from `Mesha` top-center (`Mesh·B..`), making it natural for East Indian readers. |

#### Six Chart Views (Vargas & Bhava Chalita)

| UI Tab | Sanskrit Meaning | Why Normal Users Need This |
|---|---|---|
| **Rashi (D1)** | Main birth sky (`30°` divisions) | Your foundational life map: temperament, vitality, relationships, overall tendencies. |
| **Navamsha (D9)** | 9th harmonic (`3°20'` each) | Deep inner strength of planets, dharma, marriage/partnership alignment, and *Vargottama* checks. |
| **Dashamsha (D10)** | 10th harmonic (`3°` each) | Career direction, leadership style, profession, and public contribution. |
| **Siddhamsa (D24)** | 24th harmonic (`1°15'` each) | Academic learning, analytical skill, higher education, and mastery of subjects. |
| **Saptamsha (D7)** | 7th harmonic (`4°17'` each) | Creativity, mentorship, progeny, and lasting output. |
| **Bhava Chalita** | Sripati / Cusp-adjusted houses | Reveals when a planet physically sits in sign X visually, yet functionally influences the adjacent Bhava cusp due to exact degree placement. |

#### Reading Planet Badges Inside Chart Cells
- **`[R]` Vakri:** Retrograde apparent motion (heightened inward focus / high *Cheshta Bala*).
- **`[C]` Astangata:** Combust (close to the Sun's glare; expression feels internalized or overshadowed).
- **`[↑]` Uchcha / `[↓]` Neecha:** Exalted or Debilitated sign in `D1`/`Bhava Chalit`.
- **`[V]` Vargottama:** Planet occupies the exact same zodiac sign in both `D1` and `D9` (greatly stabilizes that planet).
- **Click Interaction:** Clicking **any planet label** or **any house cell** opens the **Shastra Pramana (Rule Inspector)** drawer on the right.

---

### Step 5 — Janma Panchanga & Namakarana Panel

*Why we need it:* Before looking at horoscopes, traditional Indian households consult the five limbs of birth time (*Pancha = 5, Anga = limbs*) to set naming sounds and measure mental/lunar alignment.

| UI Item | Astronomical Definition | Why It Matters |
|---|---|---|
| **Vara (Day)** | Weekday (`Ravivara`..`Shanivara`), measured from **sunrise to sunrise**. | Births between midnight (`00:00`) and local **Suryodaya** belong to the **previous Vedic day**—flagged clearly with a **`Pre-Suryodaya D−1`** badge! |
| **Tithi** | Every `12°` by which the Moon pulls ahead of the Sun (`#1–#15` waxing *Shukla*, `#16–#30` waning *Krishna*). | Shows lunar energy, emotional rhythm, and traditional festival/calendar alignment. |
| **Janma Nakshatra** | Which of the **27 lunar constellations** (`13°20'` each) and **4 Padas** (`3°20'` each) the Moon occupied. | **Sets the starting planet and balance of your entire 120-year Vimshottari Dasha**—the single most important timing anchor in Hindu astrology. |
| **Gana & Nadi** | Classical Nakshatra temperament (`Deva`, `Manushya`, `Rakshasa`) and constitution (`Adi`, `Madhya`, `Antya`). | Core factors used in traditional *Ashtakoota* compatibility/matchmaking. |
| **Nitya Yoga** | Sum of `(Sun + Moon) longitudes / 13°20'` (1 of 27). | Describes overarching innate luck/harmony tendency at the birth moment. |
| **Karana** | Half of a Tithi (`6°` Sun–Moon arc; 11 distinct types across 60 half-tithis). | Governs action and task-completion temperament. |
| **Namakarana Aksharas** | The **4 traditional starting sounds** (`P1..P4`) of the birth Nakshatra, with the native's exact birth Pada highlighted. | Gives parents the authentic Vedic naming syllable for baby naming (*Namakarana Samskara*). |
| **Suryodaya / Suryastamaya** | Exact local sunrise and sunset timestamps (`HH:MM:SS`). | Grounds *Vara*, *Kala Bala* (day/night strength), and *Hora* planetary hour rules. |

---

### Step 6 — Graha Bala & Yoga Vichara (The 4 Deep Analysis Tabs)

#### 1. `Graha Sthiti` (Planetary Positions Table)
Displays **Lagna + 9 Grahas** with Sign (`Mesha (Aries)`), DMS degree (`DD°MM'SS"`), Whole Sign house + optional Chalit shift (`B3 (Chalit B4)`), Nakshatra & Pada, Compound Dignity (`Exalted`, `Moolatrikona`, `Own`, `Great Friend`, `Friend`, `Neutral`, `Enemy`, `Great Enemy`, `Debilitated`), State tags, and daily orbital speed (`°/d`). Click any row to inspect that planet in detail.

#### 2. `Shadbala & Karakattwa`
- **Shadbala (6-Fold Strength in Rupas; 1 Rupa = 60 Virupas):**
  - *Why we need it:* A planet in a "good" house still underperforms if starved of strength, while an "uncomfortable" house planet can excel if powerful.
  - *6 Measured Components:* **Sthana** (sign/varga dignity), **Dig** (directional house strength), **Kala** (time of birth, waxing phase, solar declination), **Cheshta** (speed/retrograde motion), **Naisargika** (natural luminosity), **Drik** (benefic vs malefic aspects received).
  - *UI Meaning:* Each bar compares `totalRupas` against the classical vertical threshold marker (`requiredRupas`), turning muted if below minimum strength.
- **Lagna Karakattwa (`Functional Roles`):**
  - *Why we need it:* Natural benefics can turn difficult for certain ascendants, while natural malefics (like Mars for Cancer/Leo Lagna) rule both a Kendra and Trikona to become a **Yogakaraka** (beneficial achiever). Lists each planet's ruled houses plus **Yogakaraka / Benefic / Neutral / Malefic / Maraka** tags.

#### 3. `Ashtakavarga` (`SAV` Bar Chart + `BAV` Matrix)
- *Why we need it:* Provides an intuitive **point score (Bindus)** out of 8 for every sign and planet. It answers: *"Which houses/signs naturally support me throughout life and when Saturn/Jupiter transit them?"*
- **Sarva Ashtakavarga (`SAV`):** 12-sign vertical bar chart always summing to **337 Bindus** (`Sun 48 + Moon 49 + Mars 39 + Mercury 54 + Jupiter 56 + Venus 52 + Saturn 39`). Signs scoring **28+ Bindus** highlight in vermilion as supportive zones.
- **Bhinna Ashtakavarga (`BAV`):** 7×12 matrix showing individual Bindus (`0–8`) per planet per Rashi (`>= 5` highlighted).

#### 4. `Yoga & Dosha` (12 Classical Rules + Cancellation Safeguards)
Evaluates 12 verifiable combinations defined in [apps/api/src/tier2/yogas.ts](file:///d:/Rajesh/Jyotisham/apps/api/src/tier2/yogas.ts):
- **5 Pancha Mahapurusha Yogas** (*Ruchaka* Mars, *Bhadra* Mercury, *Hamsa* Jupiter, *Malavya* Venus, *Shasha* Saturn — Kendra placement in Exalted/Own/Moolatrikona dignity, moderated if combust).
- **Gaja Kesari Yoga** (Jupiter in Kendra from Moon, non-combust, non-debilitated).
- **Budhaditya Yoga** (Sun + Mercury conjunction with an explicit **`>= 3.0°` angular guard** to filter inner combustion noise).
- **Kendra-Trikona Raja Yoga** & **Dhana Yoga** (conjunction, mutual Parashara aspect, or sign exchange *Parivartana* between Kendra/Trikona or 2nd/11th + Trikona lords).
- **Vipareeta Raja Yoga** (6th/8th/12th lord placed in another Dusthana).
- **Neecha Bhanga Raja Yoga** (debilitated planet cancelled by Kendra/Moon-Kendra/aspect of sign or exaltation ruler).
- **Kuja / Mangal Dosha Cancellation Engine:**
  - *Why this matters most for Indian families:* Commercial apps frequently label Mars in houses 1, 2, 4, 7, 8, or 12 as "Manglik" blindly, causing unnecessary anxiety. Here, Tier 2 checks three classical *Bhanga* rules automatically—**(1)** Mars in Own/Exalted sign (*Aries, Scorpio, Capricorn*), **(2)** benefic *Jupiter* aspecting Mars, or **(3)** *Cancer* or *Leo* Lagna exemption—and renders a green **`Neutralized`** badge explaining why instead of fear-inducing labels. Click any card to inspect the rule math.

---

### Step 7 — Vimshottari Dasha Chakra (Life Timing Roadmap)

*Why we need it:* Birth charts show *potential*; Dashas show *when* a planet's promise activates across a 120-year cycle anchored to your Moon's birth degree inside its Nakshatra.

- **0–120y Linear Timeline Strip:** Visual proportionality across all 9 *Mahadashas* starting from the clipped birth balance, with a marker at today's date (`Vartamana Dasha`).
- **Expandable Drilldown (`MD → AD → PD`):** Click any Mahadasha row to open its 9 *Antardashas*, and expand an Antardasha to inspect *Pratyantardashas*.
- **Target Date Lookup (`Check Dasha Date`):** Pick any past, present, or future calendar date (`POST /api/v1/charts/:chartId/dasha`) to resolve the exact **4-level chain (`Mahadasha → Antardasha → Pratyantardasha → Sookshmadasha`)** down to start/end dates.

---

### Step 8 — Shastra Pramana (Click-to-Verify Rule Inspector Drawer)

*Why we need it:* Trust. Whenever an everyday user or an astrologer asks *"Why does it say Jupiter helps my chart?"*, clicking any **planet**, **house**, **Yoga card**, or **`[Rule | BPHS]` citation button** slides open a right-side audit drawer displaying:
- Exact sidereal degree, house, Nakshatra, dignity, and aspects (`incoming Drishti` + `aspectsCast`).
- Full **Panchadha Maitri** 5-fold relationship breakdown (`Natural + Temporal → Compound`), plus exact **Shadbala** 6-component Virupa table.
- Exact `jsonPath` inside `ChartSnapshot` and classical scripture citation (*BPHS*, *Brihat Jataka*, *Phaladeepika*, *Vedanga Jyotisha*).

---

### Step 9 — Shastra Phalita Vivechana & Janma Patrika PDF

- **7 Grounded Sections (`apps/api/src/tier3/synthesis.ts`):**
  1. `Janma Panchanga & Namakarana`
  2. `Core Temperament & Physical Nature`
  3. `Intellect & Educational Aptitudes`
  4. `Vitality & Lifestyle Inclinations`
  5. `Career Aptitudes & Public Impact`
  6. `Relationships & Support Systems`
  7. `Life Timeline (Vimshottari Dasha Roadmap)`
- **Instant Multilingual Switching:** Switch seamlessly between **English**, **తెలుగు (Telugu)**, and **हिन्दी (Hindi)** without recalculating Tier 1/Tier 2 math.
- **Optional Grounded Gemini Mode:** When `GEMINI_API_KEY` is configured on the API, an **`Enhance with Gemini`** toggle uses `@google/genai` (`gemini-4-hydrogen`) constrained strictly by your serialized Tier 2 facts so narrative polish cannot hallucinate degrees or invent uncomputed Yogas.
- **Ethical Guardrail (Law 4 — Minor-Safe Developmental Mode):** For natives under age 18 (`isMinor === true`), deterministic Phalita and PDF exports strictly exclude longevity estimates, medical/Balarishta fear triggers, and Kuja/marital Dosha warnings, focusing constructively on learning styles, temperament, and supportive environments.
- **Janma Patrika PDF:** Clicking **`Janma Patrika PDF`** (`GET /api/v1/charts/:chartId/pdf`) streams a printable PDF containing the drawn South Indian Rashi chart, Panchanga, Graha Sthiti, Varga summary, Vimshottari Mahadasha timeline, active Yogas, and multilingual/grounded Phalita summary.

---

## Roadmap: How to Simplify Further for Everyday Users (Core Intact)

Since your core product vision is **making deep classical Jyotisha approachable for normal users without compromising accuracy**, here are high-leverage UX enhancements you can add directly on top of the current engine:

1. **Two Reading Modes (`Sarala` Simple Mode vs `Vidwan` Scholar Mode):**
   - Today, cards show technical terms like *Shadbala Rupas*, *SAV Bindus*, *Vipareeta Raja Yoga*, and *Parashara Drishti* right away. A header toggle (`Simple View` / `Scholar View`) can keep the full Sanskrit + Rule Inspector in Scholar View while letting normal users see plain-English takeaways first (e.g., *"Strong Career Support (D10 + 10th House: 31 SAV)"* with a small *"Show Shastra Math"* link).
2. **"What Matters Right Now" Hero Card:**
   - Synthesize **Current `MD / AD` + Natal Moon Nakshatra + Active Transits (`Gochar` — great next backend feature using existing `BAV/SAV`!)** into a 3-bullet "Today & This Year Focus" box at the top before showing full tables.
3. **Humanized Badges Instead of Codes Only:**
   - Inside tooltips or Simple View, show clear labels alongside `[R]`, `[C]`, `[↑]`, `[V]` (e.g., *Retrograde — high inward drive*, *Vargottama — double consistency*).
4. **Interactive `Namakarana` Explorer for Parents:**
   - When `isMinor` is active, expand the `Namakarana Aksharas` box so parents can tap the highlighted syllable (e.g., *Bi / Bu*) to view pronunciation cues and Nakshatra traits tailored for newborns.
5. **Guided *Ashtakoota* Compatibility Page:**
   - We already compute `Gana`, `Nadi`, `Rashi`, `Nakshatra Pada`, and neutralized `Kuja Dosha`. Adding a "Compare Two Saved Charts" screen turns this existing Tier 2 data into transparent, anxiety-free 36-point *Guna Milan* matching (explaining *Nadi Dosha* and *Bhakoot* exceptions clearly).
6. **Natural Strength Stories on `Shadbala` & `Ashtakavarga`:**
   - Beneath the `SAV` bar chart and `Shadbala` bars, add one generated plain-English sentence highlighting the native's highest-scoring house (e.g., *"Your 10th House scores 33 Bindus (above 28), pointing to steady public & career support"*).

---

## Developer Reference: Setup, Architecture & Commands

### Monorepo Structure

| Package / App | Stack | Responsibility |
|---|---|---|
| `packages/contracts` | TypeScript, Zod | Shared domain types (`BirthInput`, `CalculationConfig`, `ChartSnapshot`), validation schemas, Rashi/Bhava/27-Nakshatra tables |
| `services/ganita-ts` | Node.js, Express, `sweph-wasm` | Isolated Tier 1 Swiss Ephemeris WASM microservice + `.se1` ephemeris data files |
| `services/ganita-py` | Python 3.12, FastAPI, `pyswisseph` | Optional drop-in Python microservice alternative for Linux/Docker deployments |
| `apps/api` | Node.js, Express, Mongoose, `pdfkit`, `@google/genai` | Historical timezone lookup (`geo-tz`, `luxon`), Tier 2 rule engine, Tier 3 synthesis, PDF export, MongoDB persistence |
| `apps/web` | Next.js (App Router), React, Tailwind CSS | Responsive warm-parchment UI with South/North/East SVGs, Varga switcher, Dasha Chakra, Phalita cards & Rule Inspector |

### Prerequisites & Environment Files

1. Install workspace dependencies from the repository root:
   ```bash
   npm install
   ```
2. Configure `apps/api/.env` (see [apps/api/.env.example](file:///d:/Rajesh/Jyotisham/apps/api/.env.example)):
   ```env
   PORT=4000
   CORS_ORIGIN=http://localhost:3000,http://localhost:3010
   GANITA_SERVICE_URL=http://localhost:8001

   # MongoDB Atlas (or local MongoDB); falls back safely to Memory Store if unset
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?authSource=admin&retryWrites=true&w=majority
   MONGODB_DATABASE=jyotisham

   # Optional: Enables Gemini 4 Hydrogen grounded phrasing in Tier 3
   GEMINI_API_KEY=

   # Optional: Enables Google Maps geocoding (uses OpenStreetMap Nominatim when empty)
   GOOGLE_MAPS_API_KEY=
   ```
3. Configure `services/ganita-ts/.env` (`PORT=8001`, `CORS_ORIGIN=http://localhost:4000`) and `apps/web/.env.local` (`NEXT_PUBLIC_API_URL=http://localhost:4000`).

> **Database Note:** Your MongoDB user needs `readWrite` privileges on `MONGODB_DATABASE` (e.g., `jyotisham`). If `MONGODB_URI` is omitted or unreachable, the API degrades gracefully to in-memory storage and surfaces `Memory Store` in the header.

### Running & Verifying

```bash
# Development (starts Tier 1 Ganita :8001, Express API :4000, Next.js :3000)
npm run dev
# Or run Next.js on another port (e.g., 3010) if 3000 is busy:
npx --workspace=@jyotisham/web next dev -p 3010

# Full verification suite (zero-error TypeScript check, Vitest benchmarks, Next.js/tsc builds)
npm run typecheck
npm run test
npm run build

# Production start (after npm run build)
npm run start --workspace=@jyotisham/ganita-ts
npm run start --workspace=@jyotisham/api
npx --workspace=@jyotisham/web next start -p 3010
```

### REST API Endpoints (`apps/api`)

| Method & Path | Purpose |
|---|---|
| `GET /api/v1/health` | Verifies Tier 1 Ganita connectivity, MongoDB connection status, and Gemini key status |
| `GET /api/v1/geocode?q=<city>` | Geocodes birthplace and resolves canonical IANA timezone via `geo-tz` |
| `GET /api/v1/charts` | Lists saved `ChartSnapshot` summaries from persistence |
| `POST /api/v1/charts/calculate` | Normalizes birth input, calls Tier 1 Ganita, runs Tier 2 Shastra rules, and persists `ChartSnapshot` |
| `GET /api/v1/charts/:chartId` | Retrieves a full persisted `ChartSnapshot` |
| `DELETE /api/v1/charts/:chartId` | Deletes a persisted `ChartSnapshot` and its associated `PhalitaReport` records |
| `POST /api/v1/charts/:chartId/dasha` | Computes the active 4-level `MD → AD → PD → SD` Vimshottari chain for any `targetDate` |
| `POST /api/v1/charts/:chartId/report?stream=true` | Streams or returns the 7-section Phalita report (`en`, `te`, `hi`) with citations |
| `GET /api/v1/charts/:chartId/pdf` | Generates and streams a printable `Janma Patrika` PDF |
