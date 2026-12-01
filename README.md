# SafarGo — Tourist-Only Halal Travel & Gemini AI Concierge (Zamboanga City)

Tourist-focused Halal tourism, mosque navigation, and **Gemini AI** trip planning platform for **Zamboanga City, Philippines**, built to deploy cleanly on **Google Cloud Run + Firebase Hosting + Expo**.

## Structure
- `backend/` — Laravel 11 REST API + `POST /api/v1/concierge` (Gemini 2.5 Flash grounded itinerary planner with offline fallback) + `Dockerfile` for Cloud Run
- `frontend/Web/` — Vite + React + Tailwind v4 Tourist Landing Page (`Sunlit Archipelago Editorial` design) configured for **Firebase Hosting**
- `frontend/Mobile/` — Expo React Native Tourist App (`Explore`, `Map`, `Ask AI`, `Tours`, `Profile`)

## Quick Start (Local)
```bash
# 1. Backend (set GEMINI_API_KEY in backend/.env for live Gemini responses)
cd backend
php artisan migrate --seed
php artisan serve --host=0.0.0.0 --port=8000

# 2. Web Landing Page
cd frontend/Web
npm run dev

# 3. Mobile App
cd frontend/Mobile
npx expo start
```

## Google DevFest Deployment
1. **Backend on Cloud Run:**
   ```bash
   cd backend
   gcloud run deploy safargo-api --source . --allow-unauthenticated --set-env-vars="GEMINI_API_KEY=YOUR_KEY,APP_KEY=base64:YOUR_32_BYTE_KEY"
   ```
   > Note: `backend/Dockerfile` uses container-local SQLite for hackathon/demo convenience (writes do not persist across Cloud Run restarts); switch `DB_CONNECTION` to Cloud SQL for production persistence. Note that `@rnmapbox/maps` on Mobile requires an EAS Development/Preview build rather than standard Expo Go.
2. **Web Landing Page on Firebase Hosting:**
   ```bash
   cd frontend/Web
   VITE_API_BASE_URL="https://YOUR_CLOUD_RUN_URL/api/v1" npm run build
   cd ../..
   firebase deploy --only hosting
   ```
3. **Android Demo Build for Firebase App Distribution:**
   ```bash
   cd frontend/Mobile
   eas build -p android --profile preview
   ```
