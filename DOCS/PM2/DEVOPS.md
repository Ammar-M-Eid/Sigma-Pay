# PM2 DevOps notes

## GitHub Actions and Jenkins comparison

| GitHub Actions | Jenkins |
| --- | --- |
| Hosted runners and workflow YAML live in `.github/workflows/ci.yml` | A controller and build agents must be operated by the team; `Jenkinsfile` lives in the repository |
| GitHub provides repository event triggers and `GITHUB_TOKEN` for package publishing | Configure webhooks and credential `ghcr` with a GitHub account token that can publish packages |
| SonarQube scan and quality gate run when `SONAR_HOST_URL` repository variable and `SONAR_TOKEN` secret are set | Configure Jenkins SonarQube installation and scanner, then enforce the quality gate through the server webhook and `waitForQualityGate` |
| Publishes backend and frontend images to GHCR on `main` | Publishes matching backend and frontend image tags to GHCR on the `main` branch |
| Build logs and artifacts are attached to workflow runs | Logs and archived coverage are stored by the Jenkins controller |
| Lower maintenance for this public GitHub project | More control over agents and environment, with operational maintenance cost |

GitHub Actions uses Node 22, builds the TypeScript backend, runs backend tests with `c8`, frontend Jest tests, and a Java JUnit/Mockito HTTP contract suite, builds the React app and Docker images, and publishes backend/frontend images from `main`. The Java suite verifies the running Node API rather than a duplicate Java implementation. Jenkins currently runs backend tests and builds the frontend and Docker images; its pipeline does not yet include frontend Jest or the Java contract suite. When SonarQube is configured, both pipelines wait for the quality gate before publishing. GitHub Actions uses repository variable `SONAR_HOST_URL`; Jenkins uses build variable `SONAR_ENABLED=true`. If SonarQube is not configured, both skip the scan and allow publishing after validation. The Jenkins pipeline needs the NodeJS plugin tool named `Node 22`, a SonarQube server named `SigmaPay SonarQube`, the scanner on PATH, a SonarQube webhook for `waitForQualityGate`, and Jenkins username/password credential `ghcr` for an account that can push to GHCR.

## Test framework alignment

The backend's primary unit tests remain TypeScript, using Node's built-in runner through `tsx` and repository spies against the TypeScript services. The separate `verification/java` module uses JUnit and Mockito for an HTTP test client and black-box contract checks against a running Node API. Run backend checks with `cd backend-server && npm test`; run the Java suite with `mvn --batch-mode --file verification/java/pom.xml test` while the API is listening on port 3001.

## Configure SonarQube

1. Set repository variable `SONAR_HOST_URL` to the team's SonarQube server.
2. Add secret `SONAR_TOKEN` with a project analysis token.
3. Disable SonarCloud Automatic Analysis for the project when using this CI scanner.
   Running both analysis modes causes the scanner to fail before uploading its report.
4. Configure the project quality gate and ensure the token can read its result.
5. Verify a pull request run fails when the quality gate fails.

GitHub Actions runs SonarQube for pull requests and the `main` branch when `SONAR_HOST_URL` is configured, then requires `SONAR_TOKEN` and enforces the returned gate before publishing. Other branch pushes still run the build and test validation but skip SonarQube: SonarCloud accepts their analysis uploads, but the quality-gate lookup returns HTTP 403 for that branch context. Jenkins waits for its SonarQube webhook. The Jenkinsfile uses Windows `bat` steps and therefore needs a Windows agent; change its shell steps if the team uses Linux agents.

### SonarQube troubleshooting

- `You are running CI analysis while Automatic Analysis is enabled`: disable Automatic Analysis in the SonarCloud project settings and rerun the workflow.
- `curl: (22) ... 403` during **Enforce quality gate**: analysis completed, but the workflow could not read the gate result. Non-main branch pushes skip SonarQube; for a failure on a pull request or `main`, check that `SONAR_HOST_URL` points to the analyzed project and that `SONAR_TOKEN` has the required project access.

## Hosted pipeline validation

Historical PR [#9](https://github.com/Ammar-M-Eid/Sigma-Pay/pull/9) passed its validation job in [run 45649665792](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/45649665792) for commit 78c7f86 on 2026-11-25; SonarQube was skipped for that run.

The later main-branch push [run 46181754362](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/46181754362) completed validation, the SonarQube scan and quality gate, and image publishing. Its companion [GitHub Pages run 46181754322](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/46181754322) also completed deployment. A subsequent manual CI run [50671973570](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50671973570) passed validation and the quality gate; publishing was skipped as expected for a manual dispatch.
