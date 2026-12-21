# PM2 project management evidence

The [SigmaPay SCRUM board](https://aiu-team-jkoscu8b.atlassian.net/jira/software/projects/SCRUM/boards/1/backlog) (board 1) was reconciled on 2026-12-21. Jira provides sprint states, dates, story estimates, assignees and status history. The [updated Excel sprint workbook](SigmaPay_SprintPlan_and_Burndown_Updated.xlsx) contains matching story rows, deadline outcomes and burndown charts. A copy is attached to [SCRUM-47](https://aiu-team-jkoscu8b.atlassian.net/browse/SCRUM-47).

## Final sprint status

| Sprint | Jira status | Planned dates | All stories Done | Official Jira closure (UTC) | Planned SP | Actual velocity | Remaining SP |
| --- | --- | --- | --- | --- | ---: | ---: | ---: |
| Sprint 0 (ID 2) | Closed | 2026-10-22 to 2026-11-05 | 2026-10-28 | 2026-12-21 09:59:26 | 13 | 13 | 0 |
| Sprint 1 (ID 1) | Closed | 2026-11-25 to 2026-12-09 | 2026-12-20 | 2026-12-21 09:59:30 | 13 | 13 | 0 |
| **Total** | **Both closed** | | | | **26** | **26** | **0** |

The Jira board lists only these two sprints. Both closed with all three committed stories Done and zero carryover points. Jira retained the original planned dates and historical story completion timestamps. Sprint 0 met its deadline. Sprint 1 completed all its stories 11 calendar days after its planned end.

| Sprint | Planned points | Done by planned end | Done at closure | Estimation error at planned end | Final points variance | Days past planned end to story completion |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sprint 0 | 13 | 13 | 13 | 0% | 0% | 0 |
| Sprint 1 | 13 | 0 | 13 | 100% | 0% | 11 |

The estimation error at the deadline is `abs(planned SP - completed SP at planned end) / planned SP`. Sprint 0 therefore has `abs(13 - 13) / 13 = 0%`; Sprint 1 has `abs(13 - 0) / 13 = 100%`. The final points variance uses completed points at closure, yielding 0% for each sprint. Average actual velocity across the two closed sprints is `(13 + 13) / 2 = 13 SP per sprint`.

## Completed sprint stories

| Sprint | Jira issue | Story | Story points | Owner | Status |
| --- | --- | --- | ---: | --- | --- |
| 0 | [SCRUM-18](https://aiu-team-jkoscu8b.atlassian.net/browse/SCRUM-18) | US1 Register an account | 5 | Ammar | Done |
| 0 | [SCRUM-20](https://aiu-team-jkoscu8b.atlassian.net/browse/SCRUM-20) | US3 Update profile | 3 | Ammar | Done |
| 0 | [SCRUM-22](https://aiu-team-jkoscu8b.atlassian.net/browse/SCRUM-22) | US5 Create category budgets | 5 | Mohammed Eslam | Done |
| 1 | [SCRUM-23](https://aiu-team-jkoscu8b.atlassian.net/browse/SCRUM-23) | US6 Record and categorize an expense | 5 | Mohammed Eslam | Done |
| 1 | [SCRUM-26](https://aiu-team-jkoscu8b.atlassian.net/browse/SCRUM-26) | US9 Create and track financial goal | 5 | Omar | Done |
| 1 | [SCRUM-45](https://aiu-team-jkoscu8b.atlassian.net/browse/SCRUM-45) | US24 Review service health | 3 | Mohammed Eslam | Done |

## Burndown evidence

Sprint 0's committed stories moved to Done on 2026-10-28, according to the Jira change histories for SCRUM-18, SCRUM-20 and SCRUM-22. The actual remaining work was 13 points until October 27 and zero from October 28. The guideline reaches zero at the November 5 deadline.

![Sprint 0 burndown derived from Jira](sprint0-burndown-jira-derived.svg)

Sprint 1's Jira histories for SCRUM-23, SCRUM-26 and SCRUM-45 show their Done transitions on 2026-12-20. All 13 points remained at the December 9 deadline. The actual remaining work dropped to zero on December 20 and remained zero when Jira closed the sprint on December 21.

![Sprint 1 burndown derived from Jira](sprint1-burndown-jira-derived.svg)

Both charts use a linear guideline through the planned end and the recorded issue-status transitions for actual work remaining. The charts are reconstructed from Jira history. Native Jira report screenshots are an outstanding course-evidence item tracked on [SCRUM-47](https://aiu-team-jkoscu8b.atlassian.net/browse/SCRUM-47).

## Backlog and project totals

| Scope | Planned SP | Completed SP | Remaining SP |
| --- | ---: | ---: | ---: |
| Sprint 0 | 13 | 13 | 0 |
| Sprint 1 | 13 | 13 | 0 |
| Unassigned backlog | 118 | 44 | 74 |
| **Total** | **144** | **70** | **74** |

The backlog totals exclude duplicate SCRUM-28. The six additional verified backlog stories changed to Done on 2026-12-21, totaling 36 points. SCRUM-25 (US8), SCRUM-30 (US12), SCRUM-31 (US13), SCRUM-36 (US15), SCRUM-37 (US16) and SCRUM-42 (US21) retain their original backlog assignments. SCRUM-19 accounts for the other eight completed backlog points. Epics SCRUM-11, SCRUM-13, SCRUM-17 and SCRUM-34 are Done. Backlog points stay separate from closed-sprint velocity.

## Story ownership

The current Jira assignments are Ammar (US1–US4 and US18–US19), Mohammed Eslam (US5–US8, US15–US16 and US24), Omar (US9–US12), Andrew (US13–US14 and US21), and Mohamed Ibrahim (US17, US20 and US22–US23). Ammar coordinates SCRUM-47.

## CI/CD and project evidence

[Final GitHub Actions validation](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50772201466) passed with 76 tests, successful Docker Compose verification, the SonarCloud gate and GHCR publishing. [SonarCloud](https://sonarcloud.io/project/overview?id=Ammar-M-Eid_Sigma-Pay) reported 85.7% overall coverage, 91.6% new-code coverage, zero bugs and zero vulnerabilities. [GitHub Pages deployment](https://github.com/Ammar-M-Eid/Sigma-Pay/actions/runs/50773338415) also succeeded. The [test report](../reports/TEST_REPORT.md) contains the test-case mapping and coverage evidence.

[SCRUM-47](https://aiu-team-jkoscu8b.atlassian.net/browse/SCRUM-47) remains In Progress for unresolved team and native burndown evidence. It is an unestimated project tracking task. Existing story-point estimates remain provisional pending the team's recorded Planning Poker confirmation.
