# Setting up $wap from zero (free)

You need four free accounts: Supabase, Render, Cloudflare and Resend. Plan on about 30 minutes.

## 1. Supabase (database, login, file storage)

1. Create a project at supabase.com. Pick the region closest to Arkansas (US East).
2. Open **SQL Editor**. Run `supabase/migrations/0001_init.sql`, then `0002_storage.sql`.
3. Go to **Authentication → URL Configuration**.
   - Site URL: your Cloudflare Pages URL, for example `https://swap.pages.dev`.
   - Redirect URLs: add `https://swap.pages.dev/**` and `http://localhost:3000/**`.
4. Optional: turn on Google sign-in under **Authentication → Providers → Google**. This needs an OAuth client from Google Cloud Console, which is free.
5. Write down these values.
   - **Project URL** (`https://<ref>.supabase.co`)
   - **Anon / publishable key**, which goes to the frontend
   - **Service role / secret key**, which goes to the backend only
   - **Connect → Transaction pooler** connection string (port 6543), which goes to the backend only
   - **JWT secret**, but only if your project still uses legacy HS256 signing. New projects use signing keys that the API fetches on its own.

## 2. Resend (email)

1. Sign up at resend.com and create an API key.
2. Until you verify a domain, Resend only delivers to your own address from `onboarding@resend.dev`. That is fine for testing.

## 3. Render (API)

1. Push this repo to GitHub.
2. In Render, go to **New → Blueprint** and pick the repo. It reads `render.yaml`.
3. Fill in the variables it asks for. Use the values from Supabase and Resend. Put your Pages URL in `CORS_ORIGINS` and `APP_URL`.
4. After the deploy, open `https://<service>.onrender.com/healthz`. It should say `"database": "connected"`.

## 4. Cloudflare Pages (website)

1. In Cloudflare, go to **Workers & Pages → Create → Pages → Connect to Git** and pick the repo.
2. Use these settings.
   - Root directory: `swap-nextjs`
   - Build command: `npm run build`
   - Output directory: `out`
   - Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_BASE_URL` (your Render URL), and `NODE_VERSION=22`
3. Deploy, then go back and put the final URL into Supabase (step 1.3) and Render (`CORS_ORIGINS`, `APP_URL`).

## 5. Make yourself an admin

Sign up on the site. Then copy your user id from Supabase **Authentication → Users** into `ADMIN_UIDS` on Render.

## Running locally

```bash
# API + Postgres with pgvector
cd wap-backend
docker compose up --build            # API on :8000, Postgres on :54329

# Website
cd swap-nextjs
cp .env.example .env.local           # point it at a Supabase project for real logins
npm install && npm run dev           # http://localhost:3000
```

Tests:

```bash
cd wap-backend
python -m venv .venv && .venv/bin/pip install -r requirements.txt
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:54329/postgres .venv/bin/pytest -q
```
