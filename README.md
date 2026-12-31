# SafarGo

SafarGo is a vehicle marketplace competition prototype. It helps people discover cars, compare dealership listings, save vehicles, and contact rental agencies. The interface also demonstrates an in-app car checkout and verified-buyer reviews.

> **Prototype notice:** listings and accounts are sample data. Checkout is simulated in the browser: it does not charge a card, create a real sale, or send card details to the API. Do not enter real payment information. The frontend still uses its local sample API; it is not integrated with the Docker backend yet.

## What the project demonstrates

- Browse vehicles, brands, dealerships, and rental agencies; search and filter listings.
- Compare buy offers by condition, price, mileage, availability, and seller.
- Select a car and dealership, sign in or create a customer profile, then move through a demo checkout and order confirmation.
- Review demo orders in **Account → Purchases**. A completed sample checkout makes a customer eligible to review that vehicle in the frontend sample mode.
- Ask rental agencies and sellers questions through WhatsApp. WhatsApp is an enquiry channel, not SafarGo payment or purchase processing.
- Submit a dealership-reported offline sale for customer confirmation. A confirmed offline sale is separate from the simulated checkout and is not independent proof of payment or vehicle ownership.
- Restrict vehicle and dealership reviews to verified buyers in the sample frontend and backend API.
- Explore business and admin workflows for approvals, submissions, sale claims, and disputed sale resolutions.

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router, Lucide icons |
| Backend | Node.js 22, TypeScript, Fastify 5, Zod validation |
| Database | PostgreSQL 17, Prisma 7 |
| Authentication | Argon2id password hashes, random opaque sessions stored as token hashes, HttpOnly cookies |
| Local orchestration | Docker Compose |
| CI | GitHub Actions: backend build, migrations, and PostgreSQL-backed API smoke flow |

## Run locally

### Prerequisites

- Docker Desktop with Docker Compose, or Docker Engine with the Compose plugin.
- Git, if you are cloning the repository.
- Ports `5173`, `3001`, and `5432` available (or override them in `.env`).

### Start the stack

From the repository root:

```sh
docker compose up --build
```

Open the frontend at [http://localhost:5173](http://localhost:5173). The API listens at [http://localhost:3001](http://localhost:3001), and PostgreSQL listens at `localhost:5432`. Compose waits for PostgreSQL and the API health checks before starting dependent services.

The API health endpoint is [http://localhost:3001/health](http://localhost:3001/health). A healthy response is:

```json
{"status":"ok","database":"connected"}
```

The backend container deploys Prisma migrations and seeds local sample accounts on startup. The database uses the named `safargo-postgres` volume, so data remains after stopping containers.

### Local sample accounts

All seeded accounts use the password `safargo-dev-only` by default.

| Role | Email | Example use |
| --- | --- | --- |
| Customer | `customer@example.com` | Browse, enquire, and confirm an offline sale |
| Dealership | `dealer@example.com` | View buy enquiries and attest to an offline sale |
| Brand | `brand@example.com` | Open the brand workspace |
| Rental agency | `agency@example.com` | Open the rental agency workspace |
| Admin | `admin@example.com` | Resolve disputed offline sale claims |

These credentials and seeded records are strictly for local development and CI. Change them or disable seeding before any shared deployment.

### Try the demo checkout

1. Open a vehicle with an available **Buy** listing.
2. Choose the dealership and select **Continue to checkout**.
3. Sign in or create a customer account when asked.
4. Review the vehicle and dealership, then use the demo values displayed on the page: card `4242 4242 4242 4242`, expiry `12/30`, security code `123`, and any cardholder name.
5. Place the order and open **Account → Purchases**.

The form validates values in the browser and then sends only the selected listing ID to the local sample API. No payment provider is called, no charge occurs, and card fields are not saved or transmitted. The frontend sample order is stored in the browser's local storage. The Docker API has no purchase endpoint and does not receive these sample orders.

### Stop or reset local data

Stop containers and keep the database volume:

```sh
docker compose down
```

Delete containers **and** the local PostgreSQL volume:

```sh
docker compose down -v
```

The browser sample API stores its state under the `safargo-sample` local-storage key. Clear the site's storage in browser developer tools to reset that frontend sample state. Clearing browser storage does not delete the Docker database, and deleting the Docker volume does not clear browser storage.

## Configuration

Copy `.env.example` to `.env` in the repository root to override Compose defaults:

```sh
cp .env.example .env
```

PowerShell equivalent:

```powershell
Copy-Item .env.example .env
```

| Variable | Default | Used for |
| --- | --- | --- |
| `POSTGRES_DB` | `safargo` | Local database name |
| `POSTGRES_USER` | `safargo` | Local database user |
| `POSTGRES_PASSWORD` | `safargo-local-only` in Compose | Local database password |
| `POSTGRES_PORT` | `5432` | Host port for PostgreSQL |
| `API_PORT` | `3001` | Host port for the backend |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Allowed browser origin for the backend |
| `SESSION_SECRET` | local-only placeholder | HMAC key used to hash session tokens |
| `DEMO_PASSWORD` | `safargo-dev-only` | Password used for seeded demo accounts |
| `SEED_DEMO_DATA` | `true` | Whether the API seeds demo data on startup |

Do not commit `.env` or use the default secrets and sample passwords on an internet-facing environment. `.env.example` is a template, not a production configuration.

## Architecture and repository map

```text
.
├── .github/workflows/       GitHub Actions workflows
├── backend/
│   ├── prisma/               PostgreSQL schema, migration, and demo seed
│   ├── scripts/              Backend CI smoke flow
│   └── src/                  Fastify API, database client, and auth helpers
├── docs/                     Product notes and project documentation
├── frontend/
│   └── src/
│       ├── api/              Shared API types and local sample implementation
│       ├── components/       Shared interface components
│       ├── pages/            Marketplace, account, checkout, and dashboards
│       ├── state/            Browser session and interaction state
│       └── styles/           SafarGo visual theme and responsive styles
├── docker-compose.yml        Local frontend, API, and PostgreSQL stack
└── README.md
```

### Frontend data mode

`frontend/src/api/index.ts` selects the browser sample implementation in `frontend/src/api/mock/`. That implementation is useful for exercising the competition UI without a running API. Its rules and storage are not a security boundary. Frontend account, listing, purchase, review, and admin changes are local sample interactions.

### Backend API

The backend is a separate Fastify service backed by PostgreSQL. The current API provides:

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Confirm API and database connectivity |
| `GET` | `/api/v1/auth/me` | Read the current session user |
| `POST` | `/api/v1/auth/register` | Create a customer or pending business account |
| `POST` | `/api/v1/auth/sign-in` | Sign in and issue a session cookie |
| `DELETE` | `/api/v1/auth/session` | End the current session |
| `PATCH` | `/api/v1/me` | Update the signed-in user's profile |
| `GET` | `/api/v1/business` | Read the signed-in business profile |
| `GET`, `POST` | `/api/v1/enquiries` | List or create customer enquiries |
| `GET` | `/api/v1/business/sale-enquiries` | List eligible buy enquiries for an approved dealership |
| `POST` | `/api/v1/business/sale-enquiries/:enquiryId/attest` | Attest that a sale occurred outside the app |
| `GET` | `/api/v1/sale-claims` | List a customer's sale confirmations |
| `POST` | `/api/v1/sale-claims/:claimId/confirm` | Confirm or dispute an offline sale claim |
| `GET` | `/api/v1/admin/sale-claims` | List disputed claims for an admin |
| `POST` | `/api/v1/admin/sale-claims/:claimId/resolve` | Resolve a disputed claim and log the decision |
| `GET`, `PUT` | `/api/v1/vehicles/:vehicleId/reviews` and `/review` | Read or write verified-buyer vehicle reviews |
| `GET`, `PUT` | `/api/v1/sellers/:sellerId/reviews` and `/review` | Read or write verified-buyer dealership reviews |

The API does **not** currently expose marketplace catalogue/search routes or payment/order routes. The frontend has not been switched to an HTTP adapter, so the Docker API database and frontend browser sample data are separate.

### Security boundaries in the prototype

- The API hashes account passwords with Argon2id and stores only a hash of each random session token in PostgreSQL.
- Session cookies are HttpOnly, use `SameSite=Lax`, and become `Secure` when `NODE_ENV=production`.
- The API validates request bodies, applies global and sign-in rate limits, checks roles/ownership, and validates browser origins and mutation request headers.
- Demo accounts and default secrets are development-only. The current project still needs deployment-specific secret management, HTTPS, privacy/retention decisions, operational monitoring, and a real payment integration before production use.
- The frontend mock can imitate permission checks but cannot secure data; authoritative access checks belong on the backend.

## GitHub Actions

The **Backend API** workflow provisions a temporary PostgreSQL service, installs backend dependencies, generates the Prisma client, compiles TypeScript, applies migrations, seeds test fixtures, starts the API, and runs an HTTP smoke flow. The smoke flow checks database health, customer registration/session/profile/logout, enquiry creation, dealership-only sale attestation, customer confirmation, and verified review creation. It runs for pushes, pull requests, and manual workflow dispatches.

The documentation workflow checks top-level Markdown files and patch whitespace. CI is a useful regression check, not a security audit or proof of production readiness.

## Useful commands

Run the frontend independently (requires Node.js 22+):

```sh
cd frontend
npm ci
npm run dev
```

Build the frontend:

```sh
cd frontend
npm run build
```

Build the backend (requires Node.js 22+ and its configured database environment for runtime commands):

```sh
cd backend
npm ci
npm run db:generate
npm run build
```

Backend package scripts also include `db:migrate` for local migration development, `db:deploy` for applying committed migrations, `db:seed` for local sample data, and `test:smoke` for the CI API smoke flow (the smoke command starts its own API process and expects a migrated, seeded database).

## Troubleshooting

- **A port is already in use:** set `API_PORT` or `POSTGRES_PORT` in `.env`; for the Vite port, edit the Compose frontend port mapping.
- **The API stays unhealthy:** inspect `docker compose logs backend db`, confirm the database health check passes, and check the `DATABASE_URL` values assembled by Compose.
- **A schema change is missing:** rebuild/restart with `docker compose up --build`; the backend container runs `prisma migrate deploy` at startup.
- **Frontend data differs from API data:** this is expected until the frontend adapter is integrated. The browser mock uses local storage; the backend uses PostgreSQL.
- **Checkout orders disappear in another browser:** demo orders are browser-local sample data, not server orders.
- **A browser sample account looks stale:** clear the `safargo-sample` site storage to reseed it.

## Project documents

- [Product and backend behavior notes](docs/APP.md)
- [Terms of Use draft](https://github.com/guuly05/SafarGo/blob/feat/project-readme-ci-legal/docs/legal/TERMS.md)
- [Privacy Policy draft](https://github.com/guuly05/SafarGo/blob/feat/project-readme-ci-legal/docs/legal/PRIVACY.md)

The legal and privacy documents describe this prototype and have open deployment details. Replace the owner/contact placeholders and review the applicable jurisdiction before offering SafarGo to the public.

## Contributing

1. Create a feature branch for your change.
2. Keep frontend sample behavior and backend behavior clearly labeled when they are not integrated.
3. Never commit real credentials, `.env` files, or user payment data.
4. Open a pull request with the user problem, implementation summary, and validation steps.

## License

See [LICENSE](LICENSE).
