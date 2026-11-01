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
- Week 9: Step 4, layouts and shared components (merged through PR #4). The Figma design isn't ready, so the look
  copies `reference/frontend-old`.
  - Theme: every color, font (Geist), text size, corner and spacing is a named value in `src/index.css`.
    Changing the design later = changing that file. Rule added to `CLAUDE.md`.
  - Components in `src/components/`: Sidebar, TopBar, PageHeader, Card, StatCard, Button, StatusBadge, Table,
    LoadingState, EmptyState, ErrorState, ErrorScreen, Avatar, BrandMark. Icons: `lucide-react` 1.57.0 (pinned).
  - Layouts in `src/layouts/`: AppLayout (sidebar, logged-in roles), PublicLayout (visitors), AuthLayout (login
    screens), RepositoryLayout (`/repository*`: sidebar when logged in, public header otherwise). Sidebar menus per
    role are in `layouts/navigation.ts`.
  - Access: logged out -> `/login?from=<page>`, and back to that page after login. Wrong role -> 403 page inside
    the user's own layout. Group decision: no 401 page (the redirect replaces it). Each route group in
    `src/router.tsx` says which role may open it (`handle: onlyFor('ADMIN')`); each page sets its top-bar title.
  - TEMPORARY fake login: `src/api/session.ts` (one fake user per role, remembered in the browser) and the
    "Log in as a fake user" buttons on `/login` (`src/pages/auth/DevLogin.tsx`).
- Week 9: first draft of `docs/api.md` on branch `docs/api-draft` (from `main`), marked "DRAFT, needs Davi's
  review": all 24 endpoints, who may call them, example JSON, and 16 open questions at the end.
- Week 9: branch cleanup. Deleted the merged branches `chore/codespaces` and `feat/layouts-components` (local and
  GitHub); `chore/docker-setup`, `chore/backend-skeleton` and `feat/frontend-skeleton` were already gone. Removed
  the empty `refs/original` folder from the local `.git`. `docs/api-draft` stays until Davi's review is done.

## How to run (fresh clone)
1. `cp .env.example .env` and `cp backend/.env.example backend/.env`
2. `docker compose up -d`
3. `cd backend && npm install && npx prisma migrate dev && npm run dev`
4. Open http://localhost:3000/health; it should say `{"status":"ok","database":"ok"}`
5. In a second terminal: `cd frontend && npm install && npm run dev`
6. Open http://localhost:5173; it redirects to `/login`. Pick a fake user under "Log in as a fake user", then use
   the sidebar or the "Skeleton routes" links to click through every page. "Log out" is at the bottom of the sidebar.

## Next
- **Next session starts here:** Davi reviews `docs/api.md` (branch `docs/api-draft`) and answers its open
  questions. Then Step 5, mock API (`feat/mock-api`): `src/api/` returning mock data shaped exactly like the
  examples in `docs/api.md`. Pages can then be built with the shared components.
- Update the group's shared plan doc: no 401 page (logged-out users are redirected to `/login`), and the
  styling rule above.
- Lock the decisions in `docs/plan.md` with the group.
- When the real login exists: replace the inside of `src/api/session.ts` with `POST /auth/login` + JWT, build the
  real form in `LoginPage.tsx`, delete `DevLogin.tsx`.
- When the Figma PNGs arrive: change the values in `frontend/src/index.css` first, then adjust components.
- Davi: login (bcrypt + JWT) on top of the backend shell, following `docs/api.md`.
- Backend must create the MinIO bucket (`MINIO_BUCKET`) on startup if it doesn't exist; nothing creates it yet.

## Blocked / questions
- `docs/design/` has no PNGs yet (Devina).
- The mock API waits for Davi's review of `docs/api.md` (open questions 1–6 change who can see and download what).
