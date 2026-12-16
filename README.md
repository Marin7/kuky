# Kuky — Español con Paula

Personal website for Paula, a Spanish teacher targeting Romanian students.  
Full-stack: React 19 SSR frontend + Java Spring Boot REST API.

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TanStack Start (SSR), TanStack Router, TailwindCSS 4, Shadcn UI |
| Backend | Java 21, Spring Boot 3.5, Spring Security, plain JDBC (NamedParameterJdbcTemplate) |
| Database | PostgreSQL 17+ |
| Auth | JWT in `HttpOnly; Secure; SameSite=Lax` cookies, 7-day rolling session |
| Email | JavaMailSender (Mailpit for local dev) |
| Meetings | Zoom Server-to-Server OAuth (stub provider for local dev) |
| Build | Vite 7 (frontend), Gradle (backend) |
| CI | GitHub Actions |

## Local dev setup

### Prerequisites

- **Node.js 22+** (Vite 7 minimum; Node 20 is too old)
- **Java 21**
- **PostgreSQL 17+** running locally (pgAdmin works)
- **Mailpit** for SMTP capture — `mailpit` (SMTP on port 1025, web UI on http://localhost:8025)

### 1. Database

Run once in psql:

```sql
CREATE DATABASE kuky_dev;
CREATE USER kuky WITH PASSWORD 'kuky';
GRANT ALL PRIVILEGES ON DATABASE kuky_dev TO kuky;
GRANT CREATE ON SCHEMA public TO kuky;
ALTER USER kuky WITH SUPERUSER;
```

### 2. Backend

```bash
cd back-end
./gradlew bootRun --args='--spring.profiles.active=local'
# API → http://localhost:8081
```

Flyway runs all migrations automatically on first start. The teacher account
(`paula@kuky.es` by default in local profile) is promoted to `ADMIN` on startup
by `AdminBootstrap` — the role lands in the JWT on her next login.

### 3. Frontend

```bash
cd front-end
npm install
npm run dev
# App → http://localhost:8080
```

No environment variables needed for local dev — the API client falls back to
`http://localhost:8081` automatically.

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page — hero, features, CTA |
| `/sobre-mi` | Paula's bio and teaching stats |
| `/cuenta` | Register, login, logout, forgot/reset password |
| `/reservas` | Public schedule, 1-on-1 booking with Zoom, upcoming & past classes |
| `/aprendizaje` | Student-only: class intro, presentations, homework |
| `/panel` | **Admin-only**: availability, homework authoring, presentation builder |

## Other commands

```bash
# Frontend
npm run lint      # ESLint
npm run build     # Production build → dist/

# Backend
./gradlew build   # Compile + test
./gradlew test    # Tests only
```

## Production environment variables

Set these in your hosting environment before deploying.

### Backend

| Variable | Description |
|----------|-------------|
| `DB_URL` | JDBC URL — `jdbc:postgresql://host:5432/kuky` |
| `DB_USERNAME` | Database username |
| `DB_PASSWORD` | Database password |
| `APP_JWT_SECRET` | HS256 signing key, ≥32 characters (`openssl rand -base64 48`) |
| `COOKIE_SECURE` | Auth cookie `Secure` flag — `true` with HTTPS (default); `false` for temporary HTTP / IP-only deploys |
| `CORS_ALLOWED_ORIGIN` | Frontend origin — e.g. `http://YOUR_IP:8080` or `https://kuky.es` |
| `FRONTEND_BASE_URL` | Used in email links — same origin as the frontend |
| `MAIL_HOST` | SMTP host |
| `MAIL_PORT` | SMTP port (typically 587 for STARTTLS) |
| `MAIL_USERNAME` | SMTP username (`api` for Mailtrap) |
| `MAIL_TOKEN` | Mailtrap API token (used as SMTP password) |
| `MAIL_FROM` | From address |
| `TEACHER_EMAIL` | Paula's email — receives booking notifications and gets promoted to ADMIN on startup |
| `ZOOM_ACCOUNT_ID` | Zoom Server-to-Server OAuth — leave blank to use the stub provider |
| `ZOOM_CLIENT_ID` | Zoom client ID |
| `ZOOM_CLIENT_SECRET` | Zoom client secret |
| `ZOOM_USER_ID` | Zoom user who hosts meetings (default: `me`) |

### Frontend

| Variable | Description |
|----------|-------------|
| `VITE_API_BASE_URL` | Backend origin — e.g. `http://YOUR_IP:8081` or `https://api.kuky.es` (no trailing slash) |
| `VITE_SITE_URL` | Public site URL for SEO — same as frontend origin |

See [`.env.example`](.env.example) for a copy-paste starting point (used by `docker-compose.yml` on the VM). For an IP-only smoke deploy, keep `COOKIE_SECURE=false` and use `http://YOUR_IP:8080` / `:8081` throughout; flip to HTTPS + `COOKIE_SECURE=true` once you have a domain.

## Deploying to the VM

Images are built by GitHub Actions ([`images.yml`](.github/workflows/images.yml)), not on the VM — building needs ~1.5 GB of RAM and leaves gigabytes of build cache, running needs neither. Every push to `main` pushes `ghcr.io/marin7/kuky-back-end` and `ghcr.io/marin7/kuky-front-end` tagged `latest`, the branch name and `sha-<commit>`; any other branch can be built by hand from the Actions tab (**Images → Run workflow**).

**One-time setup**

1. In GitHub → repo **Settings → Secrets and variables → Actions → Variables**, add `VITE_API_BASE_URL` and `VITE_SITE_URL` (the front-end bakes them in at build time, so change them there, then rebuild).
2. On the VM, log in to the registry with a GitHub personal access token (classic) that has only the `read:packages` scope:
   ```bash
   echo <token> | docker login ghcr.io -u marin7 --password-stdin
   ```

**Each deploy** (in the repo folder on the VM, after the workflow finished):

```bash
git pull                      # picks up docker-compose.yml changes
docker compose pull
docker compose up -d
docker image prune -f         # drop the previous images
```

`IMAGE_TAG` in `.env` picks which tag to run (default `latest`): set it to a branch name (e.g. `release-v2`) or `sha-<commit>` to pin or roll back. Never run `docker compose up --build` on the VM.

## Project structure

```
kuky/
├── front-end/          # React 19 + TanStack Start SSR app
│   ├── src/
│   │   ├── components/ # UI primitives (Shadcn), auth forms, scheduling, etc.
│   │   ├── lib/        # API clients (auth, scheduling, resources, learning, admin)
│   │   └── routes/     # File-based pages (TanStack Router)
├── back-end/           # Java 21 + Spring Boot 3.5 REST API
│   ├── src/main/
│   │   ├── java/com/kuky/backend/
│   │   │   ├── auth/       # Register, login, JWT, password reset, activation
│   │   │   ├── scheduling/ # Public schedule, bookings, Zoom integration
│   │   │   ├── resources/  # Catalog, purchases, receipts
│   │   │   ├── learning/   # Homework, past classes, presentations (student)
│   │   │   ├── admin/      # Backoffice: availability, homework, presentations
│   │   │   └── config/     # Security, CORS, Flyway, JWT, scheduling properties
│   │   └── resources/
│   │       ├── application.yaml        # Production config (env var placeholders)
│   │       ├── application-local.yaml  # Local dev overrides
│   │       └── db/migration/           # Flyway migrations V1–V14
├── .env.example            # Production secrets template for docker-compose
└── .github/workflows/ci.yml  # CI: backend build+test, frontend lint+build
```
