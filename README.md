# Todo App

[![CI](https://github.com/sehmim/foci-todo/actions/workflows/ci.yml/badge.svg)](https://github.com/sehmim/foci-todo/actions/workflows/ci.yml)

A full-stack to-do app: a React single-page app on a REST API, with data saved to a JSON file.

**Stack:** TypeScript, Node.js 24, pnpm workspaces · Express 5 · React 19, React Router, Vite, Tailwind CSS · Zod · Vitest, Supertest, Playwright · Docker

## Run it

Requires Node.js 24 and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev                  # web app on http://localhost:5173, API on :3000
pnpm build && pnpm start  # production build, served by the API on http://localhost:3000
```

With Docker:

```bash
docker build -t todo-app .
docker run -p 3000:3000 -v todo-data:/app/backend/data todo-app
```

Settings come from environment variables: `PORT` (default `3000`) and `DATA_FILE` (default `data/todos.json`). For local overrides, copy `backend/.env.example` to `backend/.env`.

## Test it

```bash
pnpm test                                                 # unit + integration
pnpm --filter @todo/e2e exec playwright install chromium  # once
pnpm test:e2e                                             # end-to-end
pnpm lint && pnpm typecheck
```

CI runs all of these, plus `pnpm audit` and a smoke test of the Docker image.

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
| `GET`    | `/api/health`               | 200     |          |

`GET /api/todos` accepts `status=completed|incomplete|overdue`, `sort=createdAt|dueDate|title` and `order=asc|desc`. Errors look like `{ "error": { "message": "Validation failed", "details": [{ "path": "title", "message": "Title is required" }] } }`.

## Design

```
frontend (React) ──/api──▶ backend (Express) ──▶ todos.json
        └────── shared (Zod schemas + types) ──────┘
```

- **Shared contract.** `shared/` holds the Zod schemas. The API validates requests with them and the UI reuses them for types and form validation, so the two can't drift apart.
- **MVC with a service layer.** Routes → controllers (HTTP only) → services (business rules) → models. Services and controllers throw domain errors, and one middleware maps them to status codes.
- **Repository pattern.** Storage sits behind `TodoRepository`, with an in-memory store and a JSON file store. Moving to a database is one new class.
- **Safe file writes.** Each write goes to a temp file that is renamed into place, writes are queued so none are lost, and a failed write is undone in memory.
- **Frontend.** Custom hooks hold server state and refetch after each change. React Router gives every to-do a URL (`/todos/:id`), and filters live in the query string.
- **Caching.** Hashed assets are cached for a year, `index.html` is always revalidated, and unchanged API responses return `304`.
- **12-factor.** Config from environment variables (validated at startup), logs to stdout, port binding through `PORT`, graceful shutdown on `SIGTERM`.

Each requirement and the tests that verify it are listed in [docs/spec.md](docs/spec.md).

## Testing strategy

- **Unit:** the shared schemas, and the service with an in-memory store and a fixed clock.
- **Integration:** one contract suite runs against both stores (restarts, overlapping writes, failed writes). Supertest covers every endpoint and its error responses without opening a port.
- **End-to-end:** Playwright drives the production build through every action, deep links and the 404 page.

## Assumptions

- The app runs as one process; the file store isn't shared between processes.
- "Overdue" means not completed and due before today, in UTC.
- Past due dates are allowed. Titles are 1–200 characters, descriptions up to 2000.
- To-dos without a due date sort last.

## Trade-offs and next steps

- **A JSON file instead of a database** is fine for one process. To scale on GCP: move storage to Cloud SQL through `TodoRepository`, run the API as stateless containers on Cloud Run (it already reads `PORT` and shuts down cleanly on `SIGTERM`), serve the React build from Cloud Storage with Cloud CDN, keep secrets in Secret Manager, and add pagination with filtering in SQL.
- **No authentication, rate limiting or security headers.** All of these are needed before going public.
- **No frontend unit tests.** The components are thin and covered end to end.
- **TypeScript runs through tsx with no compile step.** It's simpler; compile if startup time matters.

## Built with coding agents

Built with Claude Code. [CLAUDE.md](CLAUDE.md) gives agents the project map, rules and definition of done, and [docs/spec.md](docs/spec.md) is the spec they work from. I reviewed every change, wrote the commits, and verified behaviour with the tests and CI.
