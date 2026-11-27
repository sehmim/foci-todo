# Todo App

A small full-stack to-do list: a React single-page app on top of a REST API, with tasks persisted to a JSON file.

The focus is on architecture, testing and code quality rather than visual polish.

## Features

- Add, list, view, update and delete to-dos
- Mark a to-do as completed or incomplete
- Filter (completed / incomplete / overdue) and sort (due date / created date / title)
- One set of validation rules shared by the client and the server
- Data persists between runs (`backend/data/todos.json`)

## Tech stack

| Concern         | Choice                                    |
| --------------- | ----------------------------------------- |
| Language        | TypeScript (strict), Node.js 24           |
| Monorepo        | pnpm workspaces                           |
| Backend         | Express 5                                 |
| Frontend        | React 19 (hooks) + Vite                   |
| Styling         | Tailwind CSS v4                           |
| Validation      | Zod (shared between backend and frontend) |
| Tests           | Vitest, Supertest, Playwright             |
| Lint and format | ESLint, Prettier                          |

## Architecture

```
┌────────────────┐   HTTP /api/todos   ┌───────────────────────────────────────────┐
│    frontend    │ ──────────────────▶ │                  backend                  │
│   React SPA    │ ◀────── JSON ────── │  routes → controllers → services → models │
└───────┬────────┘                     └─────────────────────┬────────────────┬────┘
        │                                                    │                │
        │        ┌────────────────────────────────┐          │                ▼
        └──────▶ │ shared: Zod schemas + types    │ ◀────────┘          todos.json
                 └────────────────────────────────┘
```

The backend follows **MVC with a service layer**:

- **Routes** map URLs to controller methods.
- **Controllers** deal with HTTP only: they validate input, call the service, and set status codes.
- **Services** hold the business rules: creating to-dos, completion, filtering, sorting and "overdue".
- **Models** hold the data. A `TodoRepository` interface has two implementations: an in-memory store (used in tests) and a JSON file store (used at runtime).

The **frontend** keeps server state in custom hooks (`useTodos`, `useTodo`) on top of a small typed API client. Components only render and call hooks.

**`shared/`** is the API contract. The backend validates requests with its Zod schemas, and the frontend reuses them for its types and form validation, so the two can't drift apart.

## Project structure

```
shared/src/todo.schema.ts        Zod schemas, types and the "overdue" rule (the API contract)
backend/src/
  server.ts                      composition root: wires the file store, service and app
  app.ts                         createApp(): middleware and routing, never listens
  routes/                        URL → controller method
  controllers/                   HTTP in/out: validation and status codes
  services/                      business rules, filtering and sorting
  models/                        TodoRepository, in-memory store, JSON file store
  middleware/error-handler.ts    maps domain errors to JSON error responses
backend/test/                    repository contract, service and API tests
frontend/src/
  api/todos.client.ts            typed fetch wrapper
  hooks/useTodos.ts              server state: useTodos (list + mutations), useTodo (one by id)
  components/                    TodoForm, TodoList, TodoDetail, Filters
e2e/tests/                       Playwright end-to-end test
```

## Getting started

Prerequisites: Node.js 24 and pnpm 10 (`corepack enable` provides pnpm).

```bash
pnpm install
pnpm dev        # API on http://localhost:3000, web app on http://localhost:5173
```

Production build (the API also serves the built frontend):

```bash
pnpm build
pnpm start      # http://localhost:3000
```

Docker:

```bash
docker build -t todo-app .
docker run -p 3000:3000 -v todo-data:/app/backend/data todo-app
```

### Configuration

Settings come from environment variables and are validated with Zod at startup, so an invalid value stops the server with a clear error.

| Variable    | Default           | Purpose                                                        |
| ----------- | ----------------- | -------------------------------------------------------------- |
| `PORT`      | `3000`            | Port for the API (and the built frontend in production)        |
| `DATA_FILE` | `data/todos.json` | Where todos are stored; relative paths resolve from `backend/` |

For local overrides, run `cp backend/.env.example backend/.env`. The server loads `backend/.env` if it exists, using Node's built-in `process.loadEnvFile` (no dotenv package needed), and real environment variables take precedence over it. The `.env` file is git-ignored and excluded from the Docker build. In Docker, pass settings with `-e PORT=8080` or `--env-file backend/.env`.

## Running the tests

```bash
pnpm test                                                  # unit + integration
pnpm --filter @todo/e2e exec playwright install chromium   # once, downloads the browser
pnpm test:e2e                                              # builds the app and runs it against a temp data file
```

CI (`.github/workflows/ci.yml`) runs the audit, format check, lint, typecheck, all tests and the e2e test. It also builds the Docker image and smoke-tests it.

## Scripts

| Command          | What it does                        |
| ---------------- | ----------------------------------- |
| `pnpm dev`       | Run the API and web app in dev mode |
| `pnpm test`      | Unit and integration tests (Vitest) |
| `pnpm test:e2e`  | End-to-end tests (Playwright)       |
| `pnpm typecheck` | Type-check every package            |
| `pnpm lint`      | ESLint                              |
| `pnpm format`    | Prettier                            |

## API

| Method   | Path                        | Success | Errors   |
| -------- | --------------------------- | ------- | -------- |
| `POST`   | `/api/todos`                | 201     | 400      |
| `GET`    | `/api/todos`                | 200     | 400      |
| `GET`    | `/api/todos/:id`            | 200     | 404      |
| `PATCH`  | `/api/todos/:id`            | 200     | 400, 404 |
| `POST`   | `/api/todos/:id/complete`   | 200     | 404      |
| `POST`   | `/api/todos/:id/incomplete` | 200     | 404      |
| `DELETE` | `/api/todos/:id`            | 204     | 404      |

`GET /api/todos` accepts `status=completed|incomplete|overdue`, `sort=createdAt|dueDate|title` and `order=asc|desc`.

```jsonc
// Todo
{
  "id": "3f6c…",                 // UUID
  "title": "Buy milk",
  "description": null,           // string | null
  "dueDate": "2026-12-01",       // YYYY-MM-DD | null
  "isCompleted": false,
  "createdAt": "2026-11-27T10:00:00.000Z"
}

// Error
{ "error": { "message": "Validation failed", "details": [{ "path": "title", "message": "Title is required" }] } }
```

## Testing strategy

The tests follow a pyramid: many fast tests at the bottom and one slow end-to-end check at the top.

- **Unit (Vitest):** the shared schemas, and the service layer run against the in-memory repository with a fixed clock, so "overdue" tests are deterministic.
- **Integration (Vitest):**
  - One repository contract suite runs against both stores, which proves they are interchangeable. It includes a test that data survives a restart.
  - The HTTP layer is tested with Supertest against `createApp()`, covering every endpoint, status code and validation error without opening a port.
- **End-to-end (Playwright):** one test drives the production build (the API serving the SPA) through every action: add, list, view, update, complete, filter, incomplete, reload and delete.

Tests check behaviour through public interfaces, not implementation details. The clock and the storage are injected, so nothing depends on the real date or on files left over from earlier runs.

## Design decisions

- **Repository interface.** Storage can be swapped (for example to SQLite or Postgres) without touching services or controllers.
- **Safe file writes.** Writes go to a temp file that is then renamed, so a crash cannot leave a half-written `todos.json`. Writes are also queued one at a time, so concurrent requests cannot lose updates.
- **Strict schemas.** Clients cannot set server-owned fields (`id`, `isCompleted`, `createdAt`). In a `PATCH`, `null` clears an optional field.
- **Explicit `complete` / `incomplete` endpoints.** They match the domain actions, and calling them twice has the same effect as calling them once.
- **Hooks that refetch after each change.** This is simple and always consistent with the server. TanStack Query is the upgrade path if caching or optimistic updates are needed.
- **Errors are mapped in one place.** Services throw domain errors (`NotFoundError`, `ValidationError`), and one middleware turns them into status codes. Malformed JSON returns 400, and unexpected errors return a generic 500 that never leaks internals.
- **Supply-chain hardening.** pnpm blocks dependency install scripts, skips any package version published less than 24 hours ago, and enforces Node 24. CI pins GitHub Actions to commit SHAs and runs `pnpm audit`. The Docker image runs as a non-root user with production dependencies only.

## Assumptions

- The app runs as a single process; the file store's write queue is not safe across processes.
- "Overdue" means not completed and due before today, using the UTC date.
- A past due date is allowed when creating a to-do.
- Titles are trimmed and must be 1–200 characters. Descriptions are at most 2000 characters.
- When sorting by due date, items without one go last.
- The API lists oldest first by default; the UI asks for newest first.

## Trade-offs and next steps

- **JSON file instead of a database.** This is enough for one user and one process. A database can be added by implementing `TodoRepository`.
- **No authentication, pagination, rate limiting or security headers.** All are out of scope here, and they should be added before the app is exposed publicly.
- **TypeScript runs through `tsx` in production, with no compile step.** This keeps one less build artifact. Compile with `tsc` or esbuild if startup time matters.
- **No frontend component unit tests.** Component logic is thin, and the e2e test covers it. Add React Testing Library tests if the components grow.
- **No Postman collection.** The Supertest suite already covers the API, and it runs in `pnpm test` and CI with no extra tooling.
