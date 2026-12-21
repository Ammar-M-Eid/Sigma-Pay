# PM2 DevOps notes

## GitHub Actions and Jenkins comparison

| GitHub Actions | Jenkins |
| --- | --- |
| Hosted runners and workflow YAML live in `.github/workflows/ci.yml` | A controller and build agents must be operated by the team; `Jenkinsfile` lives in the repository |
| GitHub provides repository event triggers and `GITHUB_TOKEN` for package publishing | Configure webhooks and credential `ghcr` with a GitHub account token that can publish packages |
| SonarQube scan and quality gate are required on main and same-repository PRs | The existing Jenkinsfile supports a configured SonarQube server and scanner |
| Publishes backend and frontend images to GHCR on `main` | Publishes matching backend and frontend image tags to GHCR on the `main` branch |
| Coverage, JUnit XML, and SonarQube metric reports appear in the run summary and artifacts | Jenkins archives backend coverage |
| Lower maintenance for this public GitHub project | More control over agents and environment, with operational maintenance cost |

GitHub Actions uses Node 22 and Java 21, runs the backend c8, frontend Jest, and CI verification-tool coverage suites, compiles the application, starts the Docker Compose stack, executes JUnit/Mockito tests through its API gateway, and verifies the frontend JavaScript and CSS assets. The stack is stopped after validation. The scanner imports the three LCOV reports and must pass the quality gate before GHCR publishing. GitHub Pages deploys only the validated main revision.

The existing Jenkinsfile is retained for the course's earlier Jenkins work. Current pipeline verification uses GitHub Actions.

## Test framework alignment

The backend's primary unit tests remain TypeScript, using Node's built-in runner through `tsx` and repository spies against the TypeScript services. The separate `verification/java` module uses JUnit and Mockito for an HTTP test client and black-box contract checks against a running Node API. Run backend checks with `cd backend-server && npm test`; run the Java suite with `mvn --batch-mode --file verification/java/pom.xml test` while the API is listening on port 3001.

## Configure SonarQube

1. Set repository variable `SONAR_HOST_URL` to the team's SonarQube server.
2. Add secret `SONAR_TOKEN` with a project analysis token.
3. Disable SonarCloud Automatic Analysis for the project when using this CI scanner.
   Running both analysis modes causes the scanner to fail before uploading its report.
4. Configure the project quality gate and ensure the token can read its result.
5. Verify a pull request run fails when the quality gate fails.

GitHub Actions requires the token on main and same-repository pull requests. It defaults to SonarCloud if `SONAR_HOST_URL` is absent. Fork PRs and feature branch pushes run validation without receiving project secrets. A missing token, failed scan, failed quality gate, or failed quality report prevents publishing. The report is generated from the scanner task's analysis ID and contains every gate condition, overall and new-code coverage, reliability, security, maintainability, duplication, and issue counts. It appears in the Actions job summary and the `sonarqube-report` artifact, and in the Actions job log.
### SonarQube troubleshooting

- `You are running CI analysis while Automatic Analysis is enabled`: disable Automatic Analysis in the SonarCloud project settings and rerun the workflow.
- `curl: (22) ... 403` during **Enforce quality gate**: analysis completed, but the workflow could not read the gate result. Non-main branch pushes skip SonarQube; for a failure on a pull request or `main`, check that `SONAR_HOST_URL` points to the analyzed project and that `SONAR_TOKEN` has the required project access.

## Hosted pipeline validation

Historical PR [#9](https://github.com/Ammar-M-Eid/Sigma-Pay/pull/9) passed its validation job in [run 45649665792](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/45649665792) for commit 78c7f86 on 2026-11-25; SonarQube was skipped for that run.

The later main-branch push [run 46181754362](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/46181754362) completed validation, the SonarQube scan and quality gate, and image publishing. Its companion [GitHub Pages run 46181754322](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/46181754322) also completed deployment. A subsequent manual CI run [50671973570](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50671973570) passed validation and the quality gate; publishing was skipped as expected for a manual dispatch.

The [main CI run 50764714322](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50764714322) completed validation, SonarQube quality gate, and GHCR publishing on 2026-12-21. The [SonarCloud project dashboard](https://sonarcloud.io/project/overview?id=Ammar-M-Eid_Sigma-Pay) displays the current analysis.

The [GitHub Actions main run 50769332113](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50769332113) passed validation (76 tests), the SonarQube gate (85.7% overall coverage and 91.6% new-code coverage), and GHCR publishing. The linked [Pages deployment 50770535096](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50770535096) passed too. Docker hardening disables dependency lifecycle scripts and runs application containers as non-root users, verified by CI.
