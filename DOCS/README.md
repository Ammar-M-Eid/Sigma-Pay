# SigmaPay documentation

Start with the repository [README](../README.md) for project setup and runtime
instructions. Documents are grouped by their primary purpose:

## Architecture and requirements

- [Architecture overview](architecture/ARCHITECTURE_OVERVIEW.md)
- [Requirements document](<architecture/SIGMAPAY_Requirments_FINAL V1.pdf>)
- [Architecture diagrams and layer references](architecture/)
- [Design-to-code traceability](architecture/TRACEABILITY.md)
- [Updated class diagram](architecture/SigmaPay_Updated_ClassDiagram.puml)

## Application guides

- [Application guide](guides/README_APP.md)
- [Implementation guide](guides/IMPLEMENTATION_GUIDE.md)
- [Feature inventory](guides/COMPLETE_FEATURES.md)
- [GitHub Pages deployment](guides/DEPLOYMENT_GITHUB_PAGES.md)

## Design references

- [Design critique](design/DESIGN_CRITIQUE.md)
- [Pattern reference](design/PATTERN_REFERENCE_CARD.md)
- [Interface refactoring notes](design/INTERFACE_REFACTORING_SUMMARY.md)
- [UI enhancement summary](design/UI_ENHANCEMENT_SUMMARY.md)
- [Visual enhancement guide](design/VISUAL_ENHANCEMENT_GUIDE.md)
- [Design update notes](design/README_DESIGN_UPDATE.md)

## Reports and delivery

- [Test report](reports/TEST_REPORT.md)
- [Submitted test report PDF](submission/SigmaPay_Test_Report.pdf)
- [Legacy design deliverable validation (2025)](reports/VALIDATION_REPORT.md)
- [Project summary](reports/SUMMARY.md)
- [Update notes](reports/UPDATE_NOTES.md)
- `reports/Deliverable1_Final_Report.txt` contains the first deliverable report.
- `submission/` contains submitted project deliverables.

## Project management

- [PM2 DevOps and CI setup](PM2/DEVOPS.md)
- [PM2 project management](PM2/PROJECT_MANAGEMENT.md)
- [PM2 traceability](PM2/TRACEABILITY.md)

## Source layout

- `backend-server/` - Express API, TypeScript services, and backend tests
- `frontend-client/` - React and TypeScript web application
- `gateway/` - Nginx API gateway configuration
- `supabase/` - Supabase-related project configuration
- `.github/workflows/` - GitHub Actions CI and Pages deployment workflows
- `verification/java/` - JUnit and Mockito API contract tests
