# SafarGo

SafarGo is a vehicle marketplace demo. Buyers can browse and contact dealerships
through WhatsApp. WhatsApp is an enquiry channel; purchases and payments are not
processed by the app. Vehicle and dealership reviews require a verified sale.

## Run the app

Install Docker Desktop, then run from the repository root:

```sh
docker compose up --build
```

Open the frontend at [http://localhost:5173](http://localhost:5173). The API is
available at [http://localhost:3001](http://localhost:3001), with its health
check at `/health`. PostgreSQL is available on port 5432. The Compose stack
creates a persistent `safargo-postgres` volume and seeds demo accounts.

Demo accounts share the password `safargo-dev-only`:

| Role | Email |
| --- | --- |
| Customer | `customer@example.com` |
| Dealership | `dealer@example.com` |
| Brand | `brand@example.com` |
| Rental agency | `agency@example.com` |
| Admin | `admin@example.com` |

The frontend currently uses its local sample API, so UI interactions and seeded
frontend examples are independent from the PostgreSQL-backed API. The Docker API
implements authentication, enquiries, sale verification, and verified reviews.

To stop the services, press `Ctrl+C` or run `docker compose down`. The database
volume remains. To remove the local database and all its data, run
`docker compose down -v`.

## Configuration

Copy `.env.example` to `.env` to override local ports and demo settings. The
default secrets and passwords are for local development only.
