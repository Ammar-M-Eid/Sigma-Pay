# SigmaPay Test Report

## Summary

This report records the automated checks completed by GitHub Actions for the
repository revision below. It describes only the behaviors covered by the
current test suites; passing tests do not imply that every application feature
or requirement is implemented.

| Evidence | Result |
| --- | --- |
| Workflow run | [CI run 50674827081](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50674827081) |
| Commit tested | `7e00a996db46da1c89ab2afa1453b030334537f2` |
| Run date | 2026-12-20 |
| Backend | 33 tests passed; TypeScript build passed |
| Frontend | 6 tests passed in 3 suites; production build passed |
| Container images | `docker compose build` passed |
| Workflow result | Validation passed; SonarQube and publishing were skipped for this manual feature-branch run |

## Coverage

Coverage was collected by `c8` for the backend and Jest for the frontend during
the same CI validation run.

| Scope | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| Backend | 70.27% | 85.49% | 73.45% | 70.27% |
| Frontend | 7.17% | 7.43% | 4.89% | 4.92% |

Frontend coverage is low because only three frontend test files currently run.
Coverage percentages measure executed code, not requirement completeness or
production readiness.

## Backend test inventory

The backend suite uses Node.js `node:test` through `tsx`, with `c8` coverage.
The 33 tests are in [`backend-server/test`](../backend-server/test).

| Area | Cases | Count | Representative coverage |
| --- | --- | ---: | --- |
| Accounts and authentication | `TC-ACCOUNT-001-002`, `TC-AUTH-001-004` | 6 | Account repository operations, registration validation, password login, account status, and user-scoped login history |
| Budgets and expenses | `TC-BUDGET-001-002` | 2 | Valid and invalid expenses, threshold alerts, and category trends |
| Goals | `TC-GOAL-001` | 1 | Goal contribution, completion at target, and missing-goal handling |
| Group savings | `TC-GROUP-001-006` | 6 | Group creation, membership, contributions, reports, and withdrawal-request limits |
| Bills | `TC-BILL-001-003` | 3 | Bill ownership, scheduled-to-paid transition, and invalid or repeated payment |
| Payments | `TC-PAY-001-004` | 4 | Payment/refund lifecycle, recurring-payment state, missing IDs, and invalid transitions |
| Reports | `TC-REPORT-001-008` | 8 | Date and category summaries, input validation, PDF export/download, pagination, and period comparisons |
| Notifications | `TC-NOTIFY-001` | 1 | Unread alert storage and user-scoped retrieval |
| Investment and learning | `TC-INVEST-001`, `TC-LEARN-001` | 2 | Investment preference validation, quiz scoring, and learner-scoped recommendations |
| **Total** |  | **33** |  |

## Frontend test inventory

The frontend suite uses Jest through `react-scripts test` and React's DOM test
environment.

| Test file | Tests | Coverage |
| --- | ---: | --- |
| [`apiClient.test.ts`](../frontend-client/src/api/apiClient.test.ts) | 4 | Report export request encoding, account identifier validation, production API URL normalization, and Pages base-path fallback |
| [`AuthPage.test.tsx`](../frontend-client/src/pages/AuthPage.test.tsx) | 1 | Weak-password validation and explicit form submission behavior |
| [`Header.test.tsx`](../frontend-client/src/components/Header.test.tsx) | 1 | Mobile navigation opens and closes after navigation |
| **Total** | **6** | **3 suites passed** |

## Reproducing the CI checks

Run these commands from the repository root.

```sh
cd backend-server
npm ci --ignore-scripts
npm test

cd ../frontend-client
npm ci --ignore-scripts
npm run test:ci
npm run build

cd ..
docker compose build
```

`npm test` builds the backend before running its tests and writes text and LCOV
coverage reports to `backend-server/coverage`. The frontend coverage report is
written under `frontend-client/coverage`.

## Scope and known gaps

- Backend tests use in-memory repositories and focused controller/service
  scenarios. They do not prove persistence across restarts or integration with
  external payment, bank, advisor, notification, or market-data providers.
- Only three frontend test files exist. The suite does not provide browser
  end-to-end, visual-regression, or broad accessibility coverage.
- No load, penetration, encryption-at-rest, session-expiration, or
  multi-user-scale test evidence is produced by these checks.
- Several application areas are explicitly demonstration-only or unavailable
  until provider integrations are implemented. Passing these tests does not
  make the demo a production financial service.
