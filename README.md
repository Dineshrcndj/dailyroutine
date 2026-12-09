# Routine Tracker (React + Vite + Supabase + NVIDIA NIM + Capacitor)

## 1. Supabase (one time)
1. Open your project > **SQL Editor** > New query. Paste `supabase/schema.sql` and **Run**.
2. **Authentication > Providers > Email**: enabled. For quick testing, turn off "Confirm email".
3. The URL and publishable key are already in `.env` (public values, protected by Row Level Security).

## 2. Deploy the web app + AI route on Vercel
1. Push this folder to a GitHub repo, then import it in Vercel (Framework: Vite).
2. **Settings > Environment Variables**, add for Production:
   - `VITE_SUPABASE_ANON_KEY` = your `sb_publishable_...` key
   - `NVIDIA_API_KEY` = your **new, rotated** `nvapi-...` key (server only, never in the app)
3. Deploy. Open the URL, create an account, then **Dashboard > Load demo data**.

## 3. Build the APK (no Android Studio needed)
1. On GitHub: repo **Settings > Secrets and variables > Actions > Variables**, add `VITE_API_BASE` = your Vercel URL (no trailing slash).
2. **Actions > Build APK > Run workflow**. After ~5 minutes download the `routine-tracker-apk` artifact and unzip it.
3. Copy `app-debug.apk` to your phone and install it (allow "install unknown apps").

Local alternative (needs Android Studio): `npm install && npx cap add android && npm run sync && npx cap open android`.

## Local development
`npm install && npm run dev`. The AI route needs Vercel: use `npx vercel dev` with `NVIDIA_API_KEY` set.
