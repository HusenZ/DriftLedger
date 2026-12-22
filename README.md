# DriftLedger

DriftLedger is a decision intelligence workspace for software teams. It records decisions together with their assumptions, alternatives, evidence and owner, while preserving each edit as an immutable version.

## Phase 1 features

- Decision, assumption, alternative and evidence data models.
- Versioned decision records: editing creates a new version and retains history.
- Validated CRUD JSON API with structured errors.
- Basic browser UI for creating, viewing, editing and deleting decisions.
- SQLite schema and migration.
- Automated validation, repository and HTTP workflow tests.
- Local build, lint and format-check scripts.

Later phases will add decision relationships, review workflows, drift detection and integrations. They are intentionally not implemented in Phase 1.

## Architecture

The backend is organized into a small layered architecture:

```text
HTTP server -> Decision service -> Decision repository -> SQLite
     ^
     |
Browser-native HTML/CSS/ES module frontend
```

The service validates commands before persistence. The repository owns SQL and creates immutable `decision_versions` rows inside transactions. SQLite foreign keys and indexes enforce the initial data model.

## Technology stack

- Node.js 22.5+ and ECMAScript modules.
- Node `http` for the API server.
- Node `node:sqlite` for SQLite access.
- Browser-native HTML, CSS and JavaScript for the frontend.
- Node built-in test runner; no runtime dependency installation is required.

## Prerequisites

Install Node.js 22.5 or newer. Node 24 is recommended because it includes the SQLite interface used by this project.

## Installation and configuration

```bash
git clone https://github.com/YOUR_GITHUB_USERNAME/DriftLedger.git
cd DriftLedger
```

No package installation is required for Phase 1. Optional configuration is available through `PORT`:

```bash
PORT=3000 npm start
```

The local SQLite file is created at `data/driftledger.sqlite`. It is ignored by Git. There are no secrets or credentials in the project.

## Database setup

The migration in `db/migrations/001_initial.sql` runs automatically when the server opens the database. It creates decisions, immutable decision versions, assumptions, alternatives and evidence tables, plus supporting indexes.

## Running the application

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000). For development with automatic restart:

```bash
npm run dev
```

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/decisions` | List decisions |
| POST | `/api/decisions` | Create a decision and version 1 |
| GET | `/api/decisions/:id` | Read the current version and version history |
| PUT | `/api/decisions/:id` | Validate and create the next version |
| DELETE | `/api/decisions/:id` | Delete a decision and its versions |

Create and update requests accept `title`, `context`, `chosenDecision`, `ownerName`, optional `ownerEmail`, `status`, `assumptions`, `alternatives` and `evidence`. See `src/validation.mjs` for the exact constraints.

## Testing and checks

```bash
npm test
npm run lint
npm run format:check
npm run build
```

The tests cover validation failures, related-record persistence, immutable version creation, not-found behavior and the main HTTP create/read/list workflow.

## Project structure

```text
db/migrations/   SQLite migrations
public/          Browser UI
scripts/         Build and verification scripts
src/             HTTP, service, validation, repository and database layers
test/            Automated tests
PLAN.md          Local-only project plan; deliberately ignored by Git
```
