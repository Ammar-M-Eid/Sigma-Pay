# GitHub Pages deployment

SigmaPay's React frontend is published at <https://ammar-m-eid.github.io/Sigma-Pay> by `.github/workflows/pages.yml` after changes reach `main`. The workflow runs the frontend tests and production build, then deploys the build artifact through GitHub Pages.

## Backend connection

GitHub Pages hosts static files; it does not run the Express microservices. The frontend uses `http://localhost:3001` during local development. For a hosted deployment, configure the repository variable `REACT_APP_API_URL` with the public base URL of a deployed SigmaPay API gateway. The Pages workflow injects that value at build time. If the variable is unset, the hosted UI loads but API-backed actions cannot reach a backend.

For local development, keep `REACT_APP_API_URL` unset to use the local gateway. To test the deployed frontend against a hosted backend, set `REACT_APP_API_URL` in **Settings → Secrets and variables → Actions → Variables** and rerun the Pages workflow.
