# Zero Risk Insurance — Backend

A production-ready REST API for an insurance administration system, built with NestJS, Prisma ORM, and PostgreSQL.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | NestJS 10 |
| ORM | Prisma 6 |
| Database | PostgreSQL 16 |
| Validation | class-validator + class-transformer |
| Security | Helmet, CORS, JWT (boilerplate) |
| Password Hashing | bcrypt (12 rounds) |
| Runtime | Node.js 22 |
| Package Manager | pnpm |

---

## Project Structure

```
src/
├── main.ts                          # Bootstrap (Helmet, CORS, global pipes)
├── app.module.ts                    # Root module
├── common/
│   ├── filters/
│   │   └── http-exception.filter.ts # Structured error responses
│   └── interceptors/
│       └── logging.interceptor.ts   # Request/response timing
└── modules/
    ├── prisma/                      # Global PrismaService
    ├── policies/                    # Policies CRUD module
    └── users/                       # Users CRUD module
```

---

## Getting Started

### Prerequisites

- [Node.js 22+](https://nodejs.org/)
- [pnpm](https://pnpm.io/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

### 1. Clone & install dependencies

```bash
git clone git@github.com:ujjwalsingh108/zero-risk-insurance-backend.git
cd zero-risk-insurance-backend
pnpm install
pnpm approve-builds   # approve native builds for bcrypt & Prisma engines
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your values
```

### 3. Start the database

```bash
docker compose up -d
```

### Postgres with Docker

This project ships with a ready-to-use PostgreSQL service in `docker-compose.yml`.

1. Ensure your `.env` database values match your local Docker setup:
    - `POSTGRES_USER`
    - `POSTGRES_PASSWORD`
    - `POSTGRES_DB`
    - `POSTGRES_PORT`
    - `DATABASE_URL`
2. Start only Postgres:

```bash
docker compose up -d postgres
```

3. Verify container health:

```bash
docker compose ps
```

4. Apply migrations and generate the Prisma client:

```bash
pnpm prisma migrate dev --name init
pnpm prisma generate
```

If you change DB credentials or port, update `DATABASE_URL` in `.env` to keep Prisma connectivity working.

### 4. Run migrations & generate Prisma client

```bash
pnpm prisma migrate dev --name init
pnpm prisma generate
```

### 5. Start the dev server

```bash
pnpm start:dev
```

API is available at `http://localhost:3000/api/v1`.

---

## API Endpoints

### Users — `/api/v1/users`

| Method | Path | Description |
|---|---|---|
| `POST` | `/users` | Create a new user |
| `GET` | `/users` | List all users |
| `GET` | `/users/:id` | Get a user by ID |
| `PATCH` | `/users/:id` | Update a user |
| `DELETE` | `/users/:id` | Delete a user |

### Policies — `/api/v1/policies`

| Method | Path | Description |
|---|---|---|
| `POST` | `/policies` | Create a new policy |
| `GET` | `/policies?status=ACTIVE` | List all policies (optional status filter) |
| `GET` | `/policies/:id` | Get a policy by ID |
| `PATCH` | `/policies/:id` | Update a policy |
| `DELETE` | `/policies/:id` | Delete a policy |

---

## Database Schema

```
User
├── id             UUID (PK)
├── email          String (unique)
├── passwordHash   String
├── firstName      String
├── lastName       String
├── role           ADMIN | AGENT | CUSTOMER
├── isActive       Boolean
└── policies       Policy[]

Policy
├── id             UUID (PK)
├── policyNumber   String (unique)
├── type           AUTO | HOME | LIFE | HEALTH | COMMERCIAL
├── status         ACTIVE | EXPIRED | CANCELLED | PENDING
├── premiumAmount  Decimal(10,2)
├── coverageAmount Decimal(12,2)
├── startDate      DateTime
├── endDate        DateTime
├── notes          String?
└── holder         User (FK)
```

---

## Available Scripts

```bash
pnpm start:dev          # Start in watch mode
pnpm start:prod         # Start compiled production build
pnpm build              # Compile TypeScript to dist/
pnpm prisma studio      # Open Prisma visual DB browser
pnpm prisma migrate dev # Create and apply a new migration
```

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | Prisma connection string | `postgresql://user:pass@localhost:5432/db` |
| `PORT` | HTTP port | `3000` |
| `JWT_SECRET` | Secret for signing JWTs | min 32 chars |
| `JWT_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_SECRET` | Secret for signing refresh JWTs | min 32 chars |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `RBAC_BOOTSTRAP_KEY` | One-time key for strict RBAC bootstrap endpoint | strong random string |

See [.env.example](.env.example) for the full list.

---

## Strict RBAC Bootstrap

If role-permission mappings are empty, an ADMIN can be blocked from permissions screens in strict RBAC mode.

Use this bootstrap flow once per environment:

1. Set `RBAC_BOOTSTRAP_KEY` in `.env`.
2. Login as an ADMIN user.
3. Call `POST /api/v1/permissions/bootstrap` with header `x-rbac-bootstrap-key`.

Example:

```bash
curl -X POST "http://localhost:3000/api/v1/permissions/bootstrap" \
    -H "Authorization: Bearer <ACCESS_TOKEN>" \
    -H "x-rbac-bootstrap-key: <RBAC_BOOTSTRAP_KEY>"
```

This endpoint is idempotent and will:

- Ensure the full permission catalog exists (`resource x action`)
- Grant default role permissions:
    - `ADMIN`: `MANAGE` on all resources
    - `AGENT` and `CUSTOMER`: baseline policy/client read/write grants

After bootstrap, use RBAC APIs normally:

- `GET /api/v1/permissions/me/effective` for frontend route/feature gating
- `POST /api/v1/permissions/roles/grant` to add role-level permissions
- `POST /api/v1/permissions/users/grant` for user-level overrides

---

## Security Notes

- Passwords are hashed with **bcrypt** (12 salt rounds) — never stored in plain text
- `passwordHash` is always stripped from API responses
- All request bodies are validated and unknown properties are rejected (`whitelist: true`, `forbidNonWhitelisted: true`)
- JWT auth endpoints are stubbed and ready to be wired to a full auth module
