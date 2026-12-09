# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Build each capability as a React route component that uses the shared `getJson` API client and renders loading, empty, success, and accessible error states. Keep API response types and request URL construction in the frontend presentation/data-access layer; do not expose the Express port or add a browser authentication flow.
- Logic tier decision: Keep Express routes thin and place validation and domain operations in `octofitService.ts`. Convert invalid input and missing resources into deliberate `400` or `404` responses through the existing application error handler, never as Mongo cast errors or `500` responses.
- Data tier decision: Define required Mongoose fields and references in the models, seed stable demo records through idempotent upserts, and preserve application and sentinel records not owned by the seed. Use MongoDB only at `27017`.
- Activity tracking approach: Validate `userId`, `teamId`, `type`, and `minutes` in the service before querying or creating. Require well-formed ObjectIds for existing user and team documents, compute positive activity points consistently, and store `user`, `team`, `type`, `minutes`, `points`, and `occurredAt`.
- Team management approach: Validate a non-empty team name and preserve submitted `name` and `mascot`. Default `members` to an empty array and accept existing member ObjectIds without changing the team-member relationship outside the team request.
- Leaderboard approach: Aggregate all activity points by team, look up the team names, sort descending by `totalPoints`, and assign a 1-based rank. Teams with no activities may remain absent from the leaderboard unless the seed or contract introduces an explicit team requirement.
- Workout suggestions approach: Decode the `:userEmail` route parameter, find the matching user, and match workout recommendations to the user's `fitnessGoal` or most recent/repeated activity pattern. Return a first result with a clear reason and return a deliberate `404` when no user exists.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Runs Mongoose validation and idempotent seed contract tests.
  - A failure means a required model field is missing, seed fixtures are incomplete or non-idempotent, or existing/sentinel records are being altered.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Runs Supertest coverage for activities, teams, leaderboard, and workout suggestions.
  - A failure means route/service behavior does not implement the API contract, reference validation is unsafe, aggregation is incorrect, or an error is returning `500` instead of a deliberate `4xx`.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Runs React route and component contract tests for API data, loading, empty, and error states.
  - A failure means a capability view is still pending, bypasses the shared API client, does not request the seeded user's workout suggestions, or lacks accessible status/alert content.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Runs TypeScript validation without emitting files.
  - A failure means Express, Mongoose, route, or service types do not compile.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Runs TypeScript validation and the Vite production build.
  - A failure means React component, routing, API, or Vite configuration types/build behavior are incomplete.

Run the data contract first, then the API contract, then the frontend contract. Run both build commands after the focused tests pass. A passing tier must not hide a failure in a downstream tier: preserve its test order and rerun the smallest failing command after each change.
