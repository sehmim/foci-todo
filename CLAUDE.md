# CLAUDE.md

Context for coding agents (Claude Code, Cursor, Copilot) working in this repo. People should start with `README.md`.

## What this is

A to-do app: a React SPA, an Express REST API, and a shared package of Zod schemas used by both. Requirements and acceptance criteria live in `docs/spec.md`. Read it before changing behaviour, and update it first when behaviour changes.

## Commands

```bash
pnpm install
pnpm dev                                   # API on :3000, web app on :5173
pnpm test                                  # unit + integration (Vitest, Supertest)
pnpm test:e2e                              # Playwright against the production build
pnpm format:check && pnpm lint && pnpm typecheck
```

## Map

- `shared/src/todo.schema.ts` is the API contract. Change validation and types here, never separately in the backend and frontend.
- `backend/src`: `routes/` → `controllers/` (HTTP only) → `services/` (business rules) → `models/` (`TodoRepository` and its stores).
- `backend/src/config.ts` reads and validates environment variables; `server.ts` wires the concrete pieces together.
- `frontend/src`: `api/` (fetch), `hooks/` (server state), `pages/` (routes), `components/` (UI), `utils/` (small helpers).

## Rules

- Controllers parse input with the shared schemas and choose success status codes. Business rules belong in `TodoService`.
- Signal failures by throwing `NotFoundError` or `ValidationError`. Only `middleware/error-handler.ts` maps errors to status codes.
- A new storage backend implements `TodoRepository` and must pass `backend/test/repository.contract.test.ts` (add it to the `describe.each` list).
- Read the time from the injected clock (`now`), never `new Date()` inside business logic, so tests stay deterministic.
- In the frontend, server data goes through `hooks/useTodos.ts`, and filters live in the URL.
- E2E tests find elements by role and label, never by CSS class.
- Configuration comes from environment variables validated in `config.ts`. Never commit `.env` files or secrets.
- Keep changes small. Don't add a dependency when a few lines of code will do.
- Prefer clear names and small helpers over comments.

## Definition of done

1. Behaviour matches `docs/spec.md`.
2. A test covers the change at the lowest sensible level.
3. `pnpm format:check`, `lint`, `typecheck`, `test` and `test:e2e` all pass.
4. The README is updated if run instructions, the API or a design decision changed.
5. The developer reviews every change and writes the commits.
