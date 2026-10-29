# Progress

Update this at the end of every Claude Code session: what got done, what's next, anything blocked.

## Done
- Week 8: plan written (`docs/plan.md`), old frontend and backend kept in `reference/`.
- Week 9: local git repo started; `reference/` is now tracked so everyone's Claude can read it (delete before final submission).
- Week 9: `docker-compose.yml` with PostgreSQL 17.11, MinIO (coollabsio rebuild, pinned release) and Mailpit v1.31.6; root `.env.example`.
- Week 9: `backend/` shell: Express 5, Prisma 5.22.0 (pinned), CORS, `GET /health`; schema from the plan migrated (`init`).

## How to run (fresh clone)
1. `cp .env.example .env` and `cp backend/.env.example backend/.env`
2. `docker compose up -d`
3. `cd backend && npm install && npx prisma migrate dev && npm run dev`
4. Open http://localhost:3000/health; it should say `{"status":"ok","database":"ok"}`

## Next
- Lock the decisions in `docs/plan.md` with the group.
- Create the GitHub repo and push `main`, `chore/docker-setup`, `chore/backend-skeleton`.
- Frontend skeleton: `frontend/` (Vite + React + TS + Tailwind + React Router), placeholder pages per route.
- Davi: write `docs/api.md`; then login (bcrypt + JWT) on top of the backend shell.
- Backend must create the MinIO bucket (`MINIO_BUCKET`) on startup if it doesn't exist; nothing creates it yet.

## Blocked / questions
- `docs/design/` has no PNGs yet (Devina).
- `docs/api.md` doesn't exist yet, so the mock API layer waits for it.
