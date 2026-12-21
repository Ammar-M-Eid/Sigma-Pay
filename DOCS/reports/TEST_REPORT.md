# SigmaPay Test Report

**Course:** CSE454 | **Project:** SigmaPay personal finance demo | **Evidence date:** 2026-12-21

**Build under test:** main commit `2ffcb079857caef84647a223a2570a986411705b` (verified in GitHub Actions on 2026-12-21). Docker security hardening is validated by the subsequent workflow.

## 1. Executive summary

The test strategy combines backend unit/controller tests, frontend Jest tests,
and Java JUnit/Mockito checks. The Java contract tests start no duplicate
backend implementation: they send HTTP requests to the real, running Node API.
All tests listed below passed in local validation.

| Test layer | Result | Coverage |
| --- | ---: | --- |
| Backend Node.js/TypeScript | 45 passed | 85.61% statements/lines, 84.53% branches, 95.72% functions |
| Frontend Jest/React | 12 passed in 4 suites | 21.06% statements, 10.19% branches, 31.42% functions, 23.34% lines |
| JUnit API contract tests | 12 passed | HTTP integration coverage; not included in c8/Jest percentages |
| JUnit/Mockito client test | 3 passed | Java request construction; not included in c8/Jest percentages |
| CI verification tools | 4 passed | 98.01% lines, 80.48% branches |
| **Total** | **76 passed, 0 failed** | Backend and frontend coverage reported separately |

The frontend-wide percentage is modest because the app contains many untested
screens. The API client itself is at 98.94% statements, 75.86% branches, 100%
functions, and 98.87% lines. Coverage is a measure of executed code, not proof
that every requirement is complete or that the demo is production-ready.

## 2. Functional requirements and pass criteria

| Requirement | Service behavior under test | Pass criteria |
| --- | --- | --- |
| FR-01 Identity and account safety | Register and normalize valid accounts; reject malformed/duplicate details; authenticate credentials; update profile, password, identity, and account status. | Valid requests create or update only the intended user; invalid credentials/details fail; serialized account responses do not disclose password hashes. |
| FR-02 Budgeting | Create budgets, record expenses/income, calculate trends, and evaluate threshold alerts. | Valid values are persisted in the service repository; totals/alerts match transactions; invalid or non-positive values are rejected. |
| FR-03 Savings goals | Create goals, accept contributions, and calculate progress/completion. | Contributions update the correct goal; progress is calculated from contributed/target amounts; missing goals and invalid transitions do not mutate data. |
| FR-04 Group savings | Manage membership, targets, deposits, reports, and withdrawal requests. | Only members can deposit/request withdrawals; duplicate membership is avoided; reported balances match accepted contributions. |
| FR-05 Payments and bills | Process/refund payments, schedule/cancel recurring payments, and pay bills. | Supported state changes occur once; unauthorized, missing, repeated, or invalid transitions are rejected without unintended updates. |
| FR-06 Reporting | Create date-filtered summaries and income/spending reports; export PDF; compare periods. | Valid requests return the expected totals or a structurally valid PDF; unsupported types and invalid date ranges fail explicitly. |
| FR-07 Notifications | Store alerts and preferences per user. | Alerts remain unread on creation, retrieval is scoped to the requested user, and saved preferences are returned. |
| FR-08 Learning and optional providers | Grade learning quizzes, save investment preferences, and report unavailable external provider integrations honestly. | Quiz and preference results match inputs; unconfigured offers/providers report unavailable instead of fabricated live data. |
| FR-09 Client/API integration | Encode routes, query parameters, JSON bodies, configured base URLs, and transport/server failures. | Requests match the API contract; invalid report account IDs make no request; errors produce explicit failure messages. |

## 3. Backend test cases

Backend tests use Node's `node:test`, `tsx`, and `c8`. The test IDs below are
present in the linked test source.

| ID | Input / requirement | Expected result | Actual result / status |
| --- | --- | --- | --- |
| TC-ACCOUNT-001 | Look up an existing and a missing account. | Existing account is returned; missing ID resolves to null. | Both repository outcomes matched. **PASS** |
| TC-ACCOUNT-002 | Create, update, and delete an account via repositories. | Stored records reflect each operation and deletion. | Create/update/delete assertions passed. **PASS** |
| TC-AUTH-001 | Add login activity for multiple users and query one user's history. | Only the requested user's history is returned. | History was user-scoped. **PASS** |
| TC-AUTH-002 | Register normalized user details, then submit malformed and duplicate details. | Valid account is created with hashed password; invalid/duplicate inputs fail. | Normalization, storage, hashing, and rejection assertions passed. **PASS** |
| TC-AUTH-003 | Log in with correct and incorrect passwords. | Correct credentials authenticate; wrong credentials fail and both attempts are recorded. | Authentication and activity assertions passed. **PASS** |
| TC-AUTH-004 | Log in after disabling account status. | Disabled account cannot authenticate. | Login was rejected. **PASS** |
| TC-AUTH-005 | Update profile with valid, duplicate, malformed, and missing-user details. | Valid changes normalize; invalid/duplicate changes do not apply. | Each update outcome matched. **PASS** |
| TC-AUTH-006 | Change username to a valid, duplicate, invalid, and missing-user value. | Valid username is normalized; invalid updates fail. | Each username outcome matched. **PASS** |
| TC-AUTH-007 | Reset password with wrong old password, weak new password, and valid credentials. | Only valid reset succeeds; only the new password authenticates. | Reset and subsequent login assertions passed. **PASS** |
| TC-AUTH-008 | Enable two-factor login and verify valid/invalid identity codes. | Two-factor blocks incomplete login; valid code succeeds; invalid code fails. | Security assertions passed. **PASS** |
| TC-AUTH-009 | Disable/enable account, verify login history, then delete account. | Account status controls login and deletion removes account data. | Lifecycle assertions passed. **PASS** |
| TC-BILL-001 | Create a bill and retrieve it as its owner. | Bill starts Scheduled and is visible to the owner. | State and ownership assertions passed. **PASS** |
| TC-BILL-002 | Pay a scheduled bill. | Bill transitions to Paid once and records payment time. | State and timestamp assertions passed. **PASS** |
| TC-BILL-003 | Request a missing bill and another user's bill. | Both requests are rejected. | Both lookup cases were rejected. **PASS** |
| TC-BUDGET-001 | Record a valid expense and a non-positive amount. | Valid expense is saved; invalid amount is rejected. | Both amount cases matched. **PASS** |
| TC-BUDGET-002 | Record category expenses and query trends/thresholds. | Category totals and threshold alerts reflect recorded expenses. | Trend and alert assertions passed. **PASS** |
| TC-BUDGET-003 | Initialize and update a budget, then analyze its expenses. | Budget state and derived analysis reflect updates. | Initialization, update, and analysis assertions passed. **PASS** |
| TC-BUDGET-004 | Record income without a budget, then aggregate transactions. | Income is recorded separately; expense totals include only expenses. | Income and aggregate assertions passed. **PASS** |
| TC-GOAL-001 | Contribute to a goal up to its target and reference a missing goal. | Reaching target completes goal; missing goal is ignored. | Completion and missing-goal assertions passed. **PASS** |
| TC-GOAL-002 | Initialize goals, track progress, and complete contributions. | Progress matches contributions and target completion. | Progress and completion assertions passed. **PASS** |
| TC-GROUP-001 | Create a savings group. | Group is stored and retrievable. | Group persistence assertion passed. **PASS** |
| TC-GROUP-002 | Join a member twice. | Membership is added once; duplicate join is prevented. | Duplicate membership assertion passed. **PASS** |
| TC-GROUP-003 | Deposit as a member/non-member, with valid/invalid amounts. | Valid member contribution is accepted; other deposits are rejected. | Member and amount checks passed. **PASS** |
| TC-GROUP-004 | Report group target and contributions; query unknown group. | Report totals match deposits; unknown group is handled. | Report and missing-group assertions passed. **PASS** |
| TC-GROUP-005 | Set shared target and make valid/invalid contributions. | Only valid member contributions update shared progress. | Contribution assertions passed. **PASS** |
| TC-GROUP-006 | Request withdrawals as member/non-member and within/above contributed share. | Only member requests within their share are recorded. | Ownership and amount-limit assertions passed. **PASS** |
| TC-INVEST-001 | Save an allowed investment strategy and an unknown option. | Allowed choices are stored; unknown choice is rejected. | Strategy assertions passed. **PASS** |
| TC-LEARN-001 | Submit quiz answers for two learners. | Answers are graded and only missed-topic resources are recommended to that learner. | Scoring and learner-scoping assertions passed. **PASS** |
| TC-NOTIFY-001 | Create an alert and retrieve alerts for its owner. | New alert is unread and returned to the owner. | Unread and ownership assertions passed. **PASS** |
| TC-PAY-001 | Process a payment then refund it twice. | Pending payment is processed and refund is accepted only once. | Payment/refund state assertions passed. **PASS** |
| TC-PAY-002 | Schedule and cancel a recurring payment. | Schedule is recorded and cancellation occurs once. | Recurring lifecycle assertions passed. **PASS** |
| TC-PAY-003 | Update/save a payment with a missing ID. | Missing payment is unchanged and not saved. | Repository state remained unchanged. **PASS** |
| TC-PAY-004 | Attempt invalid transitions from each modeled payment state. | Unsupported transitions are rejected. | All modeled invalid transitions were rejected. **PASS** |
| TC-REPORT-001 | Generate a date-filtered monthly report for one user. | Only matching user's transactions in the interval are included. | Date and user filters matched. **PASS** |
| TC-REPORT-002 | Group spending by category and generate income statement. | Category and income/expense totals are correct. | Aggregation assertions passed. **PASS** |
| TC-REPORT-003 | Use unsupported report type, missing account, and invalid dates. | Invalid inputs are rejected. | All invalid inputs were rejected. **PASS** |
| TC-REPORT-004 | Export a generated report as a PDF buffer. | Output is a valid PDF buffer. | PDF signature/Buffer assertions passed. **PASS** |
| TC-REPORT-005 | Generate single-page PDF with special report text. | PDF structure is valid and text is safely escaped. | PDF header and escape assertions passed. **PASS** |
| TC-REPORT-006 | Generate long report content. | Content wraps across valid pages with a consistent page tree. | Multi-page structure assertions passed. **PASS** |
| TC-REPORT-007 | Download a PDF and submit an invalid date range. | Valid export is served; invalid range returns client error. | Download and rejection assertions passed. **PASS** |
| TC-REPORT-008 | Compare spending across two valid periods. | Response contains the two period comparison. | Comparison assertions passed. **PASS** |
| TC-CONTROLLER-001 | Call the domain controller operations with scenario fixtures. | Success and error paths follow the service contracts. | Controller assertions passed. **PASS** |
| TC-SERVER-001 | Request health. | Server identifies demo and memory storage. | Health payload matched. **PASS** |
| TC-SERVER-002 | Call an unknown route. | HTTP 404. | Status matched. **PASS** |
| TC-SERVER-003 | Send a disallowed CORS origin. | Request is rejected. | Error response matched. **PASS** |

### Backend test source

- [Account repository cases](../../backend-server/test/account-scenario.test.ts)
- [Account and authentication controller cases](../../backend-server/test/account-controller-scenario.test.ts)
- [Billing, reporting, and login-activity cases](../../backend-server/test/billing-report-scenarios.test.ts)
- [Budget cases](../../backend-server/test/budget-scenario.test.ts) and [budget/goal edge cases](../../backend-server/test/service-edge-cases.test.ts)
- [Goal cases](../../backend-server/test/goal-scenario.test.ts)
- [Group savings cases](../../backend-server/test/group-savings.test.ts)
- [Payment transitions](../../backend-server/test/payment-state.test.ts)
- [PDF exports, group targets, budget trends, and report comparisons](../../backend-server/test/pdf-report-export.test.ts)
- [Notifications](../../backend-server/test/notification-scenario.test.ts)
- [Investment and learning features](../../backend-server/test/feature-hub-scenario.test.ts)
- [Server smoke tests](../../backend-server/test/server-smoke.test.ts)

## 4. JUnit and Mockito test cases

The Java module is a verification client for the running TypeScript service.
JUnit tests use unique demo records and real HTTP requests. Mockito verifies the Java client's POST, GET, and DELETE request construction and response handling.

| ID | Input / requirement | Expected result | Actual result / status |
| --- | --- | --- | --- |
| TC_API_001 | Call health endpoint and inspect demo-mode metadata. | HTTP 200 and service reports process-local demo mode. | Status and health payload assertions passed. **PASS** |
| TC_AUTH_010 | Register a unique user; fetch account; log in with correct/wrong passwords; repeat registration. | Created account hides password hash; correct login succeeds; wrong/duplicate requests fail. | HTTP status and response-body assertions passed. **PASS** |
| TC_BUDGET_005 | Create budget, add expense, query trends and alerts. | Expense appears in category trend and crosses configured threshold. | API response assertions passed. **PASS** |
| TC_GOAL_003 | Create goal, contribute 150 of 200, query progress. | Contribution is recorded and progress is 75% with 50 remaining. | API response asserted 75% and 50 remaining. **PASS** |
| TC_GROUP_007 | Create group with member/target, deposit, query report. | Report includes target, current balance, and member contribution. | API report assertions passed. **PASS** |
| TC_BILL_004 | Create and pay a bill twice. | First payment succeeds; repeated payment is rejected. | HTTP 201/200/404 sequence matched. **PASS** |
| TC_PAY_005 | Schedule recurring payment; retrieve, cancel, then cancel again. | Payment is listed and cancellation succeeds only once. | API lifecycle assertions passed. **PASS** |
| TC_REPORT_009 | Generate report and export PDF; submit reversed date range. | PDF begins with `%PDF-1.4`; invalid interval returns HTTP 400. | PDF signature and rejection assertions passed. **PASS** |
| TC_NOTIFY_002 | Store an alert and email preference for a unique user. | Alert and preference are returned for that user. | Notification and preference assertions passed. **PASS** |
| TC_FEATURE_001 | Query offers and learning resources. | Offers explicitly report unavailable; learning resources return demo content. | API payload assertions passed. **PASS** |
| TC_API_CLIENT_001 | Use Mockito `HttpClient` mock for a JSON POST. | Client sends correct URI, method, content type, and parses response. | Request capture and response assertions passed. **PASS** |
| TC_GOAL_004 | Use the 5000 target and 4500 current amount from the goal object diagram, then send invalid and final 500 contributions. | Invalid requests preserve 90% progress; valid contribution completes the goal at 100%. | State, progress, ownership and amount assertions passed. **PASS** |
| TC_PAY_006 | Use the 500 payment amount from the payment object diagram, then process, attempt invalid refunds and cancellation, refund and repeat. | Completed payment rejects invalid actions and transitions to Refunded once. | State and guard assertions passed. **PASS** |
| TC_API_CLIENT_002 | Mock GET and DELETE for the P-1 / U-7 fixture with HTTP 404. | Each sends one bodyless request and preserves the error status and payload. | Both Mockito cases passed. **PASS** |

- Diagram fixtures: [goal object and state](../PM2/goal-object.puml), [goal lifecycle](../PM2/goal-state.puml), [payment object](../PM2/payment-object.puml), [payment lifecycle](../PM2/payment-state.puml).

### JUnit test source

- [Live API contract tests](../../verification/java/src/test/java/com/sigmapay/SigmaPayApiContractTest.java)
- [JUnit/Mockito HTTP client test](../../verification/java/src/test/java/com/sigmapay/ApiTestClientTest.java)
- [Maven test configuration](../../verification/java/pom.xml)

## 5. Frontend test cases

| ID | Input / requirement | Expected result | Actual result / status |
| --- | --- | --- | --- |
| TC-FRONT-001 | Export PDF report for user and date range. | Correct encoded PDF URL is requested. | URL assertion passed. **PASS** |
| TC-FRONT-002 | Export report with path-like account ID. | Reject locally and do not call `fetch`. | Validation and no-request assertions passed. **PASS** |
| TC-FRONT-003 | Export JSON report with dates. | Correct report URL and query filters are requested. | URL assertion passed. **PASS** |
| TC-FRONT-004 | Configure production API URL with trailing slash. | Use configured URL without duplicate slash. | URL assertion passed. **PASS** |
| TC-FRONT-005 | Configure GitHub Pages base URL without explicit API URL. | Use Pages base path for API calls. | URL assertion passed. **PASS** |
| TC-FRONT-006 | Call account, budget, and goal methods with sample inputs. | HTTP methods, paths, query encoding, headers, and JSON payloads match contract. | 19 request mappings asserted. **PASS** |
| TC-FRONT-007 | Call report, payment, bill, group, and notification methods. | HTTP methods, paths, query encoding, headers, and JSON payloads match contract. | 21 request mappings asserted. **PASS** |
| TC-FRONT-008 | Call account lifecycle, investment, advisory, learning, offers, cards, and connection methods. | Routes and payloads match the API contract. | 16 request mappings asserted. **PASS** |
| TC-FRONT-009 | Receive structured HTTP error, unreadable response, or network error. | Client returns explicit failure responses and messages. | All four failure paths asserted. **PASS** |
| TC-FRONT-010 | Submit a weak password and inspect form control. | Weak password is rejected and submit behavior is explicit. | Auth-page assertions passed. **PASS** |
| TC-FRONT-011 | Open mobile navigation and follow a link. | Menu opens and closes after navigation. | Header interaction assertions passed. **PASS** |
| TC-FRONT-012 | Render line, bar and pie charts. | All chart titles render. | Chart assertions passed. **PASS** |

### Frontend test source

- [API client tests](../../frontend-client/src/api/apiClient.test.ts)
- [Authentication page tests](../../frontend-client/src/pages/AuthPage.test.tsx)
- [Header/navigation tests](../../frontend-client/src/components/Header.test.tsx)
- [Chart tests](../../frontend-client/src/components/Charts.test.tsx)

## 6. CI verification tests

| ID | Input | Expected result | Actual result / status |
| --- | --- | --- | --- |
| TC-CI-001 | Mock frontend index and JavaScript/CSS responses. | Both bundle requests return the expected MIME type and HTTP 200. | Both assets passed. **PASS** |
| TC-CI-002 | Mock frontend index with a missing JavaScript bundle. | The smoke check fails. | HTTP 404 triggered failure. **PASS** |
| TC-CI-003 | Mock Sonar task, failing coverage gate and metric response. | Report uses the exact analysis ID, displays values and thresholds, and writes matching summary and artifact. | All assertions passed. **PASS** |
| TC-CI-004 | Run report without Sonar credentials. | Report fails explicitly. | Missing token error matched. **PASS** |

Test code: [verification/tools.test.cjs](../../verification/tools.test.cjs).

## 7. Reproduction and pipeline

| Current main pipeline evidence | Result |
| --- | --- |
| GitHub Actions | [CI run 50769332113](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50769332113) |
| Commit | `2ffcb079857caef84647a223a2570a986411705b` |
| Validation | **Success** — 76 tests passed, container stack healthy, frontend assets served |
| SonarQube | **Quality gate passed** — 85.7% overall coverage; 91.6% new-code coverage; 0% duplication; 0 bugs |
| GHCR | Backend and frontend images published successfully |
| GitHub Pages | [Deployment succeeded](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50770535096) |
| Artifacts | Backend, frontend and verification LCOV reports; JUnit XML; SonarQube report |

The following historical workflow screenshot documents the earlier test submission.
| Hosted evidence | Result |
| --- | --- |
| GitHub Actions | [CI run #76](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50678150904) |
| Commit | `f0686a50ac247ca212ce1fb366a8eadddff68aa9` |
| Trigger | Manual dispatch on the feature branch |
| Result | **Success** — validation, tests, coverage uploads, JUnit results, and Docker image build passed |
| Conditional jobs | SonarQube and publishing were skipped, as configured for a manual feature-branch run |
| Artifacts | `backend-coverage`, `frontend-coverage`, and `junit-api-contract-results` |

![Successful GitHub Actions CI run showing validation, artifacts, and conditional jobs](assets/ci-run-50678150904.png)

From the repository root, install each module's locked dependencies and run:

```sh
cd backend-server
npm ci --ignore-scripts
npm test

cd ../frontend-client
npm ci --ignore-scripts
npm run test:ci
npm run build
```

Start the Compose stack from the repository root to test the deployed API gateway:

```sh
docker compose -p sigmapay-ci up --build --wait --wait-timeout 180
```

With the stack running, execute the JUnit and frontend smoke checks:

```sh
mvn --batch-mode --file verification/java/pom.xml test
node verification/smoke-frontend.cjs
docker compose -p sigmapay-ci down --remove-orphans
```

GitHub Actions runs the backend/frontend and verification-tool tests, builds and starts the Compose stack, executes JUnit through the API gateway, and verifies the frontend bundles. It produces coverage, JUnit XML, and SonarQube reports. The earlier workflow run emitted a
non-blocking notice that the pinned GitHub Actions currently target Node.js 20,
which GitHub is transitioning to Node.js 24.

## 8. Scope and limitations

- Backend unit tests use in-memory repositories. JUnit checks the real local API
  contract but do not validate production persistence, cross-container data
  sharing, or external provider integrations.
- Frontend tests cover the API client extensively, plus selected authentication
  and navigation behavior. They are not browser end-to-end, visual-regression,
  or broad accessibility tests; many screens remain uncovered.
- No load, penetration, encryption-at-rest, session-expiration, or
  multi-user-scale test evidence is produced by these suites.
- Payments, advisor requests, identity checks, and optional providers remain
  demonstration functionality. Passing tests do not establish production
  financial-service readiness.
