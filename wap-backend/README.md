# $wap API

FastAPI backend for $wap. It runs on Supabase (Postgres, pgvector, Auth, Storage), Resend and a local embedding model. Everything is on a free tier.

- Architecture: [../docs/architecture.md](../docs/architecture.md)
- Setting up the free accounts and deploying: [../docs/setup.md](../docs/setup.md)
- Interactive API docs: run the server and open `/docs`

## Layout

| File | What it does |
|---|---|
| `app/main.py` | App, CORS, health check, router wiring |
| `app/auth.py` | Supabase JWT validation and the `require_caller` check on every route |
| `app/database.py` | Postgres document store (one `id, doc jsonb` table per collection) |
| `app/vector_search.py` | pgvector search for profiles and skills |
| `app/embeddings.py` | fastembed (`all-MiniLM-L6-v2`, 384 dims) |
| `app/storage_service.py` | Supabase Storage uploads |
| `app/email_service.py` | Resend email |
| `app/routers/` | API routes |

`routers/swap_completion.py` and `routers/portfolio.py` still use the old Firebase code and are not mounted.

## Run locally

```bash
docker compose up --build      # Postgres with pgvector on :54329 and the API on :8000
```

The compose file uses the HS256 dev secret `local-dev-secret-change-me-0123456789`. To call the API without a Supabase project, mint a token yourself:

```bash
python -c "import time; from jose import jwt; print(jwt.encode({'sub':'dev-user','aud':'authenticated','exp':int(time.time())+86400}, 'local-dev-secret-change-me-0123456789', algorithm='HS256'))"
```

## Environment

See `.env.example`. The important ones are `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `CORS_ORIGINS` and `ADMIN_UIDS`. Set `AUTH_ENABLED=false` only for local experiments.

## Tests

```bash
python -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/pytest -q                                   # offline unit + router tests
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:54329/postgres .venv/bin/pytest -q   # adds real Postgres tests
RUN_MODEL_TESTS=1 .venv/bin/pytest tests/test_embeddings.py                                     # downloads the real model
```
