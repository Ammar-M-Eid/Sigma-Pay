# SigmaPay

SigmaPay is a React and TypeScript personal finance demo with an Express API.
It runs locally without Supabase credentials or a database.

See the [documentation index](DOCS/README.md) for architecture, implementation,
testing, deployment, and project-delivery documents.

## Run with Docker Compose

Requirements: Docker Desktop (or Docker Engine) with Compose enabled.

From the repository root:

```sh
docker compose up --build
```

Open <http://localhost:3000>. The API gateway is at `http://localhost:3001` and its
health endpoint is <http://localhost:3001/health>. It routes the existing API contract
to these domain services:

| Service | API routes |
| --- | --- |
| Identity | `/api/accounts/*` |
| Finance | `/api/budgets/*`, `/api/goals/*`, `/api/reports/*` |
| Savings | `/api/groups/*` |
| Payments | `/api/payments/*` |
| Notifications | `/api/notifications/*` |
| Feature hub | `/api/investments/*`, `/api/advisory/*`, `/api/learning/*`, `/api/offers`, `/api/cards/*`, `/api/connections/*` |

Each domain service is a separate container using the same backend image, with an Nginx API
gateway in front. The feature hub provides educational and illustrative functionality; it
does not claim live market, card, advisor, partner, or bank connections.

The frontend container uses a non-root Nginx user on internal port 8080. Compose publishes it at the same public port 3000.

Check service status with `docker compose ps`. Stop and remove the containers with
`docker compose down`.

The Compose stack deliberately does not pass `.env` into the services. The current
Supabase client is not connected to repositories; adding credentials cannot enable
persistence. Never commit `.env` or put server credentials in frontend configuration.

## Run without Docker

Install Node.js 20 or newer, then open two terminals at the repository root.

Terminal 1, start the API:

```sh
cd backend-server
npm ci
npm run dev
```

Terminal 2, start the website:

```sh
cd frontend-client
npm ci
npm start
```

Open <http://localhost:3000>; check the API at <http://localhost:3001/health>.
The React development server reads `REACT_APP_API_URL` from
`frontend-client/.env`; it defaults to `http://localhost:3001`.

## Demo mode and current limits

- The identity API implements registration and login. Passwords are stored as salted
  scrypt hashes, but users live only for that identity container's lifetime; there are
  no production sessions or external authentication provider in this demo. Registration
  requires a 3–20 character username, valid email, phone with at least 10 digits, and a
  password of at least 8 characters containing uppercase, lowercase, and a number.
- `POST /api/accounts/demo-login` enters a fixed, clearly labeled `demo-user` profile
  without a password. It is only for local demonstration; registration and password login
  remain separate API flows.
- API repositories are in memory. Data is temporary and disappears when its service restarts.
- Each domain service has its own process-local store. Data is not shared between services,
  and reports only see transactions created inside the finance service.
- Supabase and Postgres variables are placeholders for future work. The application
  currently does not save application data to Supabase, even when those variables are set.
- Payments, identity checks, notifications and account actions are demonstrations,
  not production financial services.
- Investment examples and advice responses are educational only. Quiz attempts,
  preferences, and consultation requests are held in the feature service's memory and
  disappear when that container restarts. Advisor consultations are recorded locally;
  no advisor provider is connected.
- Offers, cards, bank data, wallets, and market data return explicit unavailable states
  until their provider integrations are configured and verified.
- Supabase access requires both `SUPABASE_URL` and a server-only
  `SUPABASE_SECRET_KEY`. The server client will not fall back to a publishable key.

## Build locally

```sh
cd backend-server
npm ci
npm run build

cd ../frontend-client
npm ci
npm run build
```

## Test and verification

The backend uses Node's built-in test runner with `tsx` and `c8` coverage.
Frontend tests use Jest and React Testing Library. A separate Java 21 module
uses JUnit 6 and Mockito to exercise both the Java HTTP test client and the
running Node API over HTTP:

```sh
cd backend-server
npm ci --ignore-scripts
npm test

cd ../frontend-client
npm ci --ignore-scripts
npm run test:ci
npm run build
```

After the backend build, start its API in a separate terminal from the repository
root. Once `http://127.0.0.1:3001/health` responds, run the JUnit checks in
another terminal:

```sh
node backend-server/dist/server.js
```

```sh
mvn --batch-mode --file verification/java/pom.xml test
```

The Java contract suite expects the API to be running at
`http://127.0.0.1:3001` (override with `SIGMAPAY_API_URL`). GitHub Actions starts the Docker Compose stack, run JUnit through
its API gateway, checks the frontend assets, and archives coverage and JUnit results.
The SonarQube quality gate must pass before GHCR publishing. See the [test report](DOCS/reports/TEST_REPORT.md)
for case IDs, coverage, and limitations.

The M2 design-to-code mapping is documented in `DOCS/PM2/TRACEABILITY.md`.

## PM2 design and DevOps work

- Design diagrams and implementation traceability: `DOCS/PM2/`
- Backend tests and coverage: `cd backend-server && npm test`
- GitHub Actions: `.github/workflows/ci.yml`
- SonarQube: [SonarCloud dashboard](https://sonarcloud.io/project/overview?id=Ammar-M-Eid_Sigma-Pay), quality-gate summary and report artifact in CI; configure `SONAR_HOST_URL` and `SONAR_TOKEN`
- Jenkins: `Jenkinsfile`; see `DOCS/PM2/DEVOPS.md` for the required tool setup and comparison
- [Final sprint status and Jira evidence](DOCS/PM2/PROJECT_MANAGEMENT.md)

## Final sprint delivery

Both recorded sprints are Closed in Jira as of 2026-12-21.

| Sprint | Planned points | Completed points | Remaining points | Velocity |
| --- | ---: | ---: | ---: | ---: |
| Sprint 0 | 13 | 13 | 0 | 13 SP |
| Sprint 1 | 13 | 13 | 0 | 13 SP |

Sprint 0 completed on 2026-10-28. Sprint 1 completed on 2026-12-20, 11 calendar days after its planned deadline. The [final project management report](DOCS/PM2/PROJECT_MANAGEMENT.md) contains both burndown charts, estimation errors, Jira issue links and backlog totals.
