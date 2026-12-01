# Project Architecture & Tech Stack: SafarGo (Tourism)

> **Notice for Coding Agents:** This file is the authoritative architectural blueprint for this codebase. Before proposing, adding, or modifying features, adhere to the technologies, patterns, and boundaries declared below.

---

## 1. Core Technology Stack

| Layer | Technology | Details |
|---|---|---|
| **Web Frontend** (`frontend/Web/`) | React `^18.3.1` + Vite `^6.1.0` | Styling: Tailwind CSS `^4.0.6` (`@tailwindcss/vite`) · Maps: `leaflet` + `react-leaflet` · Icons: `lucide-react` · Test: Vitest `^5.0.5` + Testing Library |
| **Mobile App** (`frontend/Mobile/`) | Expo SDK `~57.0.14` + React Native `0.86.2` + React `19.2.3` | Navigation: `@react-navigation/native` v7 (Bottom Tabs + Native Stack) · Maps: `@rnmapbox/maps` `^10.3.5` (requires Dev Client / EAS Build) · Storage: `AsyncStorage` · Test: Jest `^30.4.2` |
| **Backend** (`backend/`) | Laravel `^11.31` (PHP `^8.2`) | API: REST JSON (`/api/v1/*`) + Sanctum `^4.0` · AI: Gemini `2.5-flash` (`ConciergeController`) · Test: Pest `^3.8` / PHPUnit `^11.0` |
| **Database & ORM** | SQLite (`backend/database/database.sqlite`) | ORM: Eloquent (`Poi`, `Amenity`, `HalalCertificate`, `Review`, `TourPackage`, `TourGuide`, `PackageBooking`) |
| **Deployment** | Cloud Run + Firebase Hosting + EAS | Backend: [backend/Dockerfile](file:///home/pheinz/Tourism/backend/Dockerfile) · Web: [firebase.json](file:///home/pheinz/Tourism/firebase.json) · Mobile: [eas.json](file:///home/pheinz/Tourism/frontend/Mobile/eas.json) |

---

## 2. Architecture & Directory Boundaries

- **Project Type:** Tourist-Only Multi-Client Monorepo (Laravel API + Vite Web + Expo Mobile)
- **Active API Surface** (`backend/routes/api.php`):
  - `GET /api/v1/health` — Service & region status
  - `GET /api/v1/sync/bundle` — Low-bandwidth offline sync payload (POIs, packages, guides, prayer times, SOS contacts)
  - `GET /api/v1/pois`, `GET /api/v1/pois/{id}` — Spatial Haversine POI discovery & details
  - `POST /api/v1/pois/{id}/reviews` — Tourist review submission & rating recalculation
  - `GET /api/v1/prayers/today` — Zamboanga City prayer schedule & Qibla bearing
  - `POST /api/v1/concierge` — Gemini AI prayer-aligned itinerary planner with deterministic grounded fallback
  - `GET /api/v1/packages`, `GET /api/v1/packages/{id}`, `POST /api/v1/packages/inquire`, `POST /api/v1/packages/bookings/{reference}/pay`, `GET /api/v1/packages/bookings/{reference}/voucher`
- **Key Directories:**
  - `backend/app/Http/Controllers/Api/V1/` — Versioned REST controllers
  - `backend/app/Http/Resources/V1/` — JSON API transformers (`PoiResource`, `AmenityResource`, `ReviewResource`)
  - `backend/database/migrations/` & `backend/database/seeders/` — Schema & Zamboanga/ZAMBASULTA seed data
  - `frontend/Web/src/` — `pages/LandingPage.jsx`, `components/`, `services/api.js` (`VITE_API_BASE_URL`)
  - `frontend/Mobile/src/` — `navigation/AppNavigator.js`, `screens/`, `components/`, `context/AppContext.js`, `services/api.js` (`EXPO_PUBLIC_API_BASE_URL`), `utils/imageSource.js`, `theme/colors.js`

---

## 3. Environment & Runtime Services

- **Backend Local Server:** `php artisan serve --host=0.0.0.0 --port=8000` (requires `APP_KEY`; optional `GEMINI_API_KEY` for live Gemini responses, otherwise serves grounded fallback)
- **Web Local Server:** `npm run dev` on port `5173` (optional `VITE_API_BASE_URL`, defaults to `http://localhost:8000/api/v1`)
- **Mobile Runtime:** `npx expo start` (optional `EXPO_PUBLIC_API_BASE_URL` for physical devices/Cloud Run; defaults to `http://10.0.2.2:8000/api/v1` on Android emulator and `http://localhost:8000/api/v1` on iOS/Web; `@rnmapbox/maps` requires EAS/dev-client build on native devices)

---

## 4. Architectural Rules for Autonomous Agents

1. **Tourist-only scope:** Do not reintroduce Merchant/MSME, Tour Guide Cockpit, or LGU Admin portals (see [GEMINI.md](file:///home/pheinz/Tourism/GEMINI.md)).
2. **Design palette fidelity:** Use tokens from [colors.js](file:///home/pheinz/Tourism/frontend/Mobile/src/theme/colors.js) (Mobile) and [index.css](file:///home/pheinz/Tourism/frontend/Web/src/index.css) (Web) — Warm Limestone `#FAF7F2`, Deep Sulu Teal `#0D3B3E`, Sunbaked Terracotta `#B84322` / `#D95D39`, Seafoam Jade `#1B7F5C`, Ochre `#E09F3E`.
3. **Offline-first parity:** All Web and Mobile API calls in `services/api.js` must preserve grounded offline fallbacks.
4. **Mobile image resolution:** Always pass POI images through `resolvePoiImage()` in [imageSource.js](file:///home/pheinz/Tourism/frontend/Mobile/src/utils/imageSource.js) so relative web paths resolve to bundled assets offline.
