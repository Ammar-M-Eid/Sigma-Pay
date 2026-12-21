# PM2 design to code traceability

This PM2 set documents implemented TypeScript service scenarios with object fixtures mirrored in `backend-server/test`. The diagrams describe the repository and service boundaries that exist in this prototype. The proposal's suggested ownership is reflected in Jira as requested; features with no implementation are called out as gaps rather than represented as working behavior.

The proposal is the scope baseline. It describes the running app as a mock prototype with in-memory data and simplified authentication, and says provider dependent functions must remain mock or unavailable until configured. The diagrams and UI follow those boundaries; they do not imply live banking, market data, or payments.

| PM2 artifact | Implementation mapping | Verification mapping |
| --- | --- | --- |
| Updated service class diagram | `system-service-classes.puml`; service, repository interfaces, repository implementations and entity types in `backend-server/src` | Scenario tests listed below exercise the modeled links |
| Account object, sequence and communication diagrams | `account-*.puml`; `AccountService` and its account repository interfaces | `backend-server/test/account-scenario.test.ts` checks save and lookup calls |
| Budget object, sequence and communication diagrams | `budget-*.puml`; `BudgetService`, `IBudgetRepository`, `ITransactionRepository` | `backend-server/test/budget-scenario.test.ts` checks ordered find/save interactions and resulting totals |
| Goal object, sequence and communication diagrams | `goal-*.puml`; `GoalService` and `IGoalRepository` | `backend-server/test/goal-scenario.test.ts` checks find/save interaction and completion state |
| Group savings object, sequence and communication diagrams | `group-savings-*.puml`; React page, API client, controller, service, repository and entities | `backend-server/test/group-savings.test.ts` uses group G-104 and verifies ordered repository calls |
| Investment strategy object, sequence and communication diagrams | `investment-*.puml`; `createFeatureHubRouter` and injectable `InvestmentStrategyStore` in `backend-server/src/api/featureHub.ts` | `backend-server/test/feature-hub-scenario.test.ts` uses a spy store to verify save/get interactions and rejects unknown options |
| Notification alert object, sequence and communication diagrams | `notification-*.puml`; `NotificationServiceBL` and `INotificationRepository` | `backend-server/test/notification-scenario.test.ts` checks the alert fixture and save/find calls |
| Payment object, sequence, communication and state diagrams | `payment-*.puml`; `PaymentsServiceBL` and `IPaymentRepository` | `backend-server/test/payment-state.test.ts` checks valid and invalid transitions plus repository calls |
| Goal state diagram | `goal-state.puml`; `GoalService.contributeToGoal` | `goal-scenario.test.ts` verifies Active to Completed at the target amount |
| CI coverage | `.github/workflows/ci.yml`; backend/frontend manifests; `verification/java/pom.xml` | Backend Node tests use `c8`; frontend tests use Jest; JUnit runs HTTP contracts against the Node API and Mockito tests the Java HTTP client |
| GitHub Actions | `.github/workflows/ci.yml` | Builds and runs 45 backend tests, 12 frontend tests, 15 JUnit/Mockito cases and 4 CI verification tests; uploads coverage and JUnit results, validates container assets, and runs the Sonar quality gate |
| SonarQube | `sonar-project.properties`, CI SonarQube job | Configure repository secret `SONAR_TOKEN` and variable `SONAR_HOST_URL`; quality gate runs after scan |
| Jenkins | Root `Jenkinsfile` | Existing Jenkinsfile retained; current CI verification is GitHub Actions. |
| Sprint plan and burndown | [Final sprint records](PROJECT_MANAGEMENT.md) and the [updated Excel workbook](SigmaPay_SprintPlan_and_Burndown_Updated.xlsx) | Jira board: [SCRUM backlog](https://aiu-team-jkoscu8b.atlassian.net/jira/software/projects/SCRUM/boards/1/backlog); workbook attached to SCRUM-47 |
| Jira burndown reconstruction | [Sprint 0 and Sprint 1 final charts](PROJECT_MANAGEMENT.md#burndown-evidence), derived from Jira issue history for SCRUM-18, SCRUM-20, SCRUM-22, SCRUM-23, SCRUM-26 and SCRUM-45 | Both sprints officially closed on 2026-12-21 with 13/13 points each |

The current local backend run passed 45/45 tests with 85.61% statement/line, 84.53% branch, and 95.72% function coverage. Frontend coverage is 21.06% statements, 10.19% branches, 31.42% functions, and 23.34% lines; the API client itself is at 98.94% statements and 98.87% lines. JUnit/Mockito passed 15 cases locally through the Compose API gateway. These coverage figures are scoped to their respective test runners; the hosted Actions run is the source for pipeline status.

## Language and test framework decision

The deployed backend is TypeScript/Node.js. Its `.test.ts` unit tests use Node's built-in test runner through `tsx` and repository spies, exercising the TypeScript services and the interactions modeled by the communication diagrams; coverage is collected by `c8`. The separate Java module supplements these tests with JUnit/Mockito HTTP contracts against the running Node API. It does not duplicate or replace backend implementation.

## Remaining PM2 evidence

- The proposal includes investment, advisory, cards, offers, tutoring, notification, and banker/operator scope that is not fully implemented in the current backend. Those proposed scenarios still need implementation or a clearly labeled design-only deliverable and team review before they can be claimed as verified.
- The [main CI run 50764714322](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50764714322) passed the SonarCloud quality gate and GHCR publishing. See the current SonarCloud report in CI.
- Jenkins still needs a configured controller, tools, credentials, and a successful run.
- The M2 brief requires an object, sequence, and communication diagram for one service scenario per member. Five implemented backend scenarios are modeled here, but the proposal’s five member ownership allocation is still proposed, and some owner services have no backend implementation. The team must map/confirm one scenario per member before claiming this item complete.
- The five representative scenarios and Jira story assignees follow the proposal's suggested assignments per the user's direction: account (Ammar), budget (Mohammed Eslam), group savings (Omar), investment options (Andrew), and notifications (Mohamed Ibrahim). US23 is assigned to Ammar and US24 to Mohammed Eslam per FR13 and FR14. The proposal still labels assignments provisional; do not claim broader team consensus unless the team confirms it.
- The proposal's cards, offers, tutoring, advisory, banking connections, and admin oversight are incomplete or unavailable in the prototype. Do not represent those as live integrations or mark their Jira stories done based only on the UI placeholders.
- Jira SCRUM-47 tracks remaining course evidence and review. The issue remains in the backlog with no sprint assignment or invented points until the team plans it.
- Sprint 0 and Sprint 1 are Closed in Jira, with 13/13 points each. Sprint 1 finished its stories 11 days after its planned end, as shown in the [final sprint report](PROJECT_MANAGEMENT.md). SCRUM-47 continues to track remaining evidence outside sprint commitment.
