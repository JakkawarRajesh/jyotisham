# Jyotisham

Explore a **Janma Kundali** (Vedic birth chart), follow planetary periods, compare two charts, or find a time for an event. One language menu controls the app, the written reading, and the downloadable PDF in **English**, **हिन्दी**, **తెలుగు**, and **संस्कृतम्**.

[Quick start](#quick-start) · [Explore the app](#explore-the-app) · [Privacy](#privacy) · [Development](#development) · [API](#api)

![Jyotisham home page with an interactive 3D wheel showing Surya and the twelve Rashis](docs/images/landing.webp)

## Quick start

Use **Node.js 22 or newer** and npm. Run both commands from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and choose **View sample chart**. You can explore the app without entering personal details. The default setup includes the city index, fonts, and Swiss Ephemeris data. It runs without a database, Python, or API keys.

The dev command builds the shared packages and starts three services.

| Service | Default address | How to check it |
| --- | --- | --- |
| Web app | [localhost:3000](http://localhost:3000) | Open a sample chart |
| Express API | [localhost:4000/api/v1/health](http://localhost:4000/api/v1/health) | Check that `ganita.status` is `online` |
| Ganita calculation service | [localhost:8001/health](http://localhost:8001/health) | Check that the service responds |

## Explore the app

The home page includes an interactive sky wheel. Choose one of the twelve Rashis to see its emblem, ruling planet, element, and Nakshatras. Select a Nakshatra to highlight its stars. The chart guide and classical references explain what goes into a reading.

![Example chart with birth details, rising sign, Moon sign, current planetary period, and birth calendar](docs/images/workspace.webp)

### Create a birth chart

1. Choose **Create my Kundali**. Enter a name, the date of birth, and the local clock time recorded at birth.
2. Type at least two letters of the birthplace. Select the matching town and region to fill in its coordinates and time zone. If the town is missing, choose **Search online** or **Enter coordinates manually**.
3. Check the time zone. If the clock showed the same time twice that day, choose the correct UTC offset. The form also flags times skipped when clocks moved forward.
4. Choose **Calculate Birth Chart**. Start with the rising sign (Lagna), Moon sign (Rashi), and birth star (Nakshatra). Select a planet or house to inspect the calculation behind it.

### Read and download a Kundali

Open **My charts** to revisit a saved chart. Use the shortcuts above the chart to jump to planetary strengths, Dasha periods, or the reading. Choose a language in the global menu, then select **Download PDF**. You can switch languages and download the same chart again without recalculating it.

The PDF includes an illustrated chart with all twelve Rashis, the birth calendar, naming syllables, planetary positions, divisional signs, Dasha periods, Yogas, and a seven-section reading. The headings, chart labels, reading, bookmarks, and filename follow the selected language. Personal names and places without a known translation keep their original spelling.

The PDF always uses the built-in reading, even when optional Gemini phrasing is enabled on screen. Readings for children focus on development, learning, and family support.

### What each tool does

| Tool | What you can explore |
| --- | --- |
| **Birth Chart** | Switch between South, North, East, and Sky Wheel views. Explore the main chart (D1), D7, D9, D10, D24, and Bhava Chalit. |
| **Panchanga** | See the lunar day, weekday, birth star, Yoga, Karana, sunrise, sunset, and traditional naming sounds. |
| **Strengths and combinations** | Review planetary strength (Shadbala), sign scores (Ashtakavarga), aspects, Yogas, Doshas, and the rules that modify them. |
| **Vimshottari Dasha** | Expand major periods into shorter periods or check which periods apply on a date. The first period shows the balance remaining at birth. |
| **Transits (Gochara)** | Compare planetary positions at local noon on a chosen date with the birth Moon sign and rising sign. |
| **Kundali Milan** | Compare two saved charts using eight traditional compatibility factors, a score out of 36, and a separate Mangal Dosha check. |
| **Muhurtha** | Choose an activity, location, and date range to rank hourly samples. The hourly samples give candidate times. They do not establish the exact start or end of a ceremony. A warning appears if sunrise required a fallback. |

The readings describe traditional interpretations. Different schools may apply different rules. In **Advanced settings**, choose the Ayanamsha, true or mean lunar nodes, house system, Dasha year length, and additional Rahu–Ketu aspects.

## Privacy

**Your saved charts stay in this browser.** Clearing site data removes the saved library. A different browser, device, or site origin has a separate library. Download a PDF if you want a copy you can keep. The built-in examples stay out of Saved Charts unless you edit them.

| Action | What happens to the data |
| --- | --- |
| Calculate or reopen a chart | The web app sends the birth details and settings to the API. Ganita processes the normalized input. The API holds up to 100 charts per process and their reports in memory until deletion, eviction, or restart. There is no permanent chart database or time-based expiry. |
| Delete a saved chart | The app removes the browser copy and requests deletion of the corresponding API cache entry. Files you have downloaded remain on your device. |
| Type a place | The API searches its [bundled GeoNames index](apps/api/assets/places/README.md). Only **Search online** sends the query to a map provider. |
| Enable Gemini | If configured and explicitly selected, Gemini receives computed chart facts, language, minor status, and selected reading text. The request excludes names and raw birth details. |

## Development

### Project layout

| Path | Responsibility |
| --- | --- |
| [apps/web](apps/web) | Next.js, React, Tailwind CSS, Three.js landing page, interactive charts, four-language interface, and browser storage |
| [packages/contracts](packages/contracts) | Shared types, Zod validation, time-zone checks, naming data, and calculation settings |
| [services/ganita-ts](services/ganita-ts) | Swiss Ephemeris in WebAssembly for astronomical positions, house cusps, sunrise, sunset, and hourly Sun and Moon positions |
| [services/ganita-py](services/ganita-py) | Alternative FastAPI and Python calculation service |
| [apps/api/src/tier1](apps/api/src/tier1) | Normalize location and time, then call Ganita |
| [apps/api/src/tier2](apps/api/src/tier2) | Apply the chart, Dasha, transit, matching, and Muhurtha rules |
| [apps/api/src/tier3](apps/api/src/tier3) | Produce readings, source references, and illustrated PDFs with embedded fonts |

See [ARCHITECTURE.md](ARCHITECTURE.md) for the service boundaries and [the city index notes](apps/api/assets/places/README.md) for data attribution and refresh instructions.

### Configuration

The defaults work for local development. To override them, copy the relevant example file to the path in the first column. Keep secret keys on the API server.

| File | Settings |
| --- | --- |
| [apps/web/.env.local](apps/web/.env.example) | `NEXT_PUBLIC_API_URL` defaults to `http://localhost:4000`. Set it before building the web app. |
| [apps/api/.env](apps/api/.env.example) | `PORT`, `CORS_ORIGIN`, and `GANITA_SERVICE_URL` configure the API. `GEMINI_API_KEY` and `GOOGLE_MAPS_API_KEY` are optional. |
| [services/ganita-ts/.env](services/ganita-ts/.env.example) | `PORT` defaults to `8001`. `CORS_ORIGIN` defaults to `http://localhost:4000`. |

For online searches, the API tries Google Maps when configured, then OpenStreetMap Nominatim. Set `NOMINATIM_SEARCH_URL` to your own search endpoint or leave its value empty to disable that fallback. Omitting the variable uses public Nominatim.

### Test and build

Run these commands from the repository root.

```sh
npm run typecheck
npm test
npm run build
```

The tests cover time-zone transitions, place selection, chart boundaries, planetary periods, matching, Muhurtha, report languages, PDF rendering, and cache behavior. [Ten native Swiss Ephemeris fixtures](apps/api/src/tests/native-ephemeris.test.ts) check the WebAssembly calculations. The [JHora-named suite](apps/api/src/tests/jhora-benchmark.test.ts) checks chart invariants. Direct comparisons against exported JHora results remain open.

### Production

Set `NODE_ENV=production` for both backend services. Configure exact HTTPS origins in `CORS_ORIGIN` for the web app on the API and for the API on Ganita. Keep [apps/api/assets](apps/api/assets) alongside the compiled API. After building, run each service in a separate process.

```sh
npm run start --workspace=@jyotisham/ganita-ts
npm run start --workspace=@jyotisham/api
npm run start --workspace=@jyotisham/web
```

With multiple API workers, route requests for the same chart to the same process. Use a shared rate-limiting proxy or your own Nominatim instance for wider searches, or disable that fallback.

## API

The base path is `/api/v1`. Use the `id` from a calculation in place of `:id`. If the API restarts or evicts a chart, reopen the saved chart to calculate it again.

| Method and path | Purpose |
| --- | --- |
| `GET /health` | Check the API, Ganita connection, and Gemini availability |
| `GET /geocode?local=1&q=Guntur` | Search the bundled city index |
| `GET /geocode?q=Guntur` | Request a wider search, with local results if providers are unavailable |
| `POST /charts/calculate` | Submit `birthInput` and optional `config` using the [request schemas](packages/contracts/src/validation.ts) |
| `POST /charts/:id/dasha` | Resolve the active periods for a `targetDate` in `YYYY-MM-DD` format |
| `POST /charts/:id/report` | Generate the reading in the requested language. Add `?stream=true` for server-sent events. |
| `GET /charts/:id/pdf?language=te` | Download in `en`, `hi`, `te`, or `sa`. Omitting the parameter defaults to English. Invalid or repeated language values return HTTP 400. |
| `GET /charts/:id/gochara?date=YYYY-MM-DD` | Calculate transits for a local date |
| `POST /milan` | Compare two charts |
| `POST /muhurtha/find` | Rank candidate times for a location, activity, and date range |
| `DELETE /charts/:id` | Remove a chart and its reports from the API cache |

The API sets `Cache-Control: private, no-store` and applies request limits. Saved chart lists are read from browser storage.
