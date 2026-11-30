# $wap architecture

Everything runs on free tiers. The only optional cost is a custom domain.

```mermaid
graph LR
    User["Browser / phone"] -->|HTTPS| Web["swap-nextjs<br/>static export on Cloudflare Pages"]
    Web -->|sign up, log in| Auth["Supabase Auth"]
    Auth -->|JWT| Web
    Web -->|REST + Bearer JWT| API["wap-backend<br/>FastAPI on Render (Docker)"]
    API --> PG["Supabase Postgres<br/>documents + pgvector"]
    API --> Store["Supabase Storage<br/>bucket: uploads"]
    API --> Mail["Resend<br/>email"]
    API -. "embeddings, in-process" .-> Model["fastembed<br/>all-MiniLM-L6-v2"]
```

| Piece | Service | Free tier limits worth knowing |
|---|---|---|
| Website + app | Cloudflare Pages, static `next build` output | Unlimited static requests. 500 builds a month. |
| Login | Supabase Auth (email + password, Google) | 50,000 monthly active users. |
| Database | Supabase Postgres | 500 MB. A free project pauses after 7 days with no activity. |
| Matching | pgvector in the same database | Shares the 500 MB. |
| Files | Supabase Storage, public bucket `uploads` | 1 GB. |
| API | Render free web service | 512 MB RAM (the API uses about 240 MB). Sleeps after 15 idle minutes, so the next request takes 30 to 60 seconds. |
| Email | Resend | 3,000 emails a month, 100 a day. |
| Embeddings | fastembed, running inside the API | No API calls and no cost. The model ships inside the Docker image. |

Check each provider's pricing page before launch. Free tiers change.

## How a request flows

1. The landing page is plain HTML built ahead of time, so it loads fast and search engines can read it. It never calls the API.
2. Sign-up and log-in talk to Supabase Auth straight from the browser. Supabase returns a signed JWT whose `sub` is the user's id.
3. The app calls the API with `Authorization: Bearer <jwt>`. `app/auth.py:require_caller` runs on every route. It checks the token against Supabase's published keys (or the legacy HS256 secret). It then makes sure any `uid` the request acts as belongs to the caller. `/admin/` routes also need the caller to be in `ADMIN_UIDS`.
4. Data lives in Postgres as JSON documents, with one `(id, doc jsonb)` table per collection. See `supabase/migrations/0001_init.sql` and `app/database.py`.
5. When a profile or skill changes, the API embeds the text with a small local model and stores the vectors in `profile_vectors` and `skill_vectors`. Search and reciprocal matching use cosine distance in pgvector. Scores use `1 / (1 + distance)`, the scale Azure AI Search used, so the old thresholds still mean the same thing.

## Security notes

- Row level security is on for every table and no policies exist, so the public Supabase API cannot read or write app data. Only the API can, through `DATABASE_URL`.
- The service role key and database URL only live on Render. The browser only gets the anon (publishable) key.
- Storage uploads go through the API with the service role key. The bucket is public for reads, so do not put private files in it.
