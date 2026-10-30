# Progress

Update this at the end of every Claude Code session: what got done, what's next, anything blocked.

## Done
- Week 8: plan written (`docs/plan.md`), old frontend and backend kept in `reference/`.
- Week 9: local git repo started; `reference/` is now tracked so everyone's Claude can read it (delete before final submission).
- Week 9: `docker-compose.yml` with PostgreSQL 17.11, MinIO (coollabsio rebuild, pinned release) and Mailpit v1.31.6; root `.env.example`.
- Week 9: `backend/` shell: Express 5, Prisma 5.22.0 (pinned), CORS, `GET /health`; schema from the plan migrated (`init`).
- Week 9: `frontend/` skeleton: Vite 8 + React 19 + TypeScript + Tailwind 4 + React Router 8. Every route from the
  pages checklist exists and shows a temporary "Coming soon" page (`src/pages/ComingSoon.tsx`); `/` redirects to
  `/login`; unknown addresses show a 404 page. One page file per route in `src/pages/<role>/`, so each teammate edits
  their own file. Empty `src/api/`, `src/components/`, `src/layouts/`, `src/types/` folders are ready for Step 4–5.

## How to run (fresh clone)
1. `cp .env.example .env` and `cp backend/.env.example backend/.env`
2. `docker compose up -d`
3. `cd backend && npm install && npx prisma migrate dev && npm run dev`
4. Open http://localhost:3000/health; it should say `{"status":"ok","database":"ok"}`
5. In a second terminal: `cd frontend && npm install && npm run dev`
6. Open http://localhost:5173; it redirects to `/login`. Use the "Skeleton routes" links to click through every page.

## Next
- **Next session starts here: Step 4, layouts and shared components** (new branch `feat/layouts-components`,
  stacked on `feat/frontend-skeleton`). One layout per role, shared Sidebar, Card, StatusBadge, Table; 401/403 pages
  and the wrong-role check; add `lucide-react` icons then (not installed yet, nothing uses them).
  Plan it first, no code until the plan is agreed.
- Lock the decisions in `docs/plan.md` with the group.
- Create the GitHub repo and push `main`, `chore/docker-setup`, `chore/backend-skeleton`, `feat/frontend-skeleton`.
- Step 5 (`feat/mock-api`): `src/api/` returning mock data shaped like `docs/api.md`, once that file exists.
- Davi: write `docs/api.md`; then login (bcrypt + JWT) on top of the backend shell.
- Backend must create the MinIO bucket (`MINIO_BUCKET`) on startup if it doesn't exist; nothing creates it yet.

## Blocked / questions
- `docs/design/` has no PNGs yet (Devina).
- `docs/api.md` doesn't exist yet, so the mock API layer waits for it.
