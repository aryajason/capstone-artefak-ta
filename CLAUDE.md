# Artefak TA Repository (UGM DIKE capstone)

A website where students upload their thesis (TA) artifacts, an admin verifies them, the student gets a confirmation code by email, and Admin Fakultas checks that code.
Core flow: upload -> admin verifies -> email code -> Admin Fakultas checks code.

The full plan is in `docs/plan.md`. Read it before planning any feature. What's done and what's next is in `docs/progress.md`.

## Stack
- Frontend: React + Vite + TypeScript + Tailwind + React Router, in `frontend/`
- Backend: Node.js + Express 5 + Prisma 5 + PostgreSQL, in `backend/`
- Files: MinIO (S3-compatible), accessed only through presigned URLs made by the backend
- Email: Nodemailer to Mailpit (local only)
- Everything runs with Docker Compose

## Who owns what
- `backend/`: Arya
- `frontend/`: Davi

This replaces the Davi and Arya split in `docs/plan.md`.

## Fixed names (never invent new ones)
- Roles: STUDENT, ADMIN, FACULTY_ADMIN (visitors don't log in)
- Submission states: DRAFT, SUBMITTED, NEED_REVISION, VERIFIED, REVOKED (UI may show SUBMITTED as "In Review")
- Access policy: PUBLIC, INTERNAL, PRIVATE. Only VERIFIED artifacts are downloadable.
- Max upload size: 100 MB per file
- Database schema: the one in `docs/plan.md`

## Rules
- Pages never hard-code data. All API calls go through `frontend/src/api/`.
- Match the PNGs in `docs/design/`. Reuse components in `frontend/src/components/`.
- Styling lives in one place: the Tailwind theme in `frontend/src/index.css` (colors, font, text sizes, corners,
  spacing). Use its names (`bg-surface`, `text-muted`, `rounded-card`, `p-page`, ...) and the shared components;
  never raw values like `#1E293B`, `gray-500` or `text-[11px]`. If a value is missing, add a name to the theme.
  Until the Figma PNGs exist, follow the look of `reference/frontend-old`.
- The API contract is `docs/api.md`. If the code and the contract disagree, stop and ask.
- `reference/` holds our old code. Read it for ideas and markup, but never import from it, and don't copy whole files without asking. Its names and logic are outdated.
- Never commit `.env`. Only `.env.example` goes to GitHub.
- Work in small steps on a feature branch. Plan first, then code.
- I'm new to web development: explain what you changed and why, in plain words.
- This is a one-semester class project for a demo, not a production system. Prefer the simplest solution that works. Handle only the errors a user could realistically hit during the demo. Write a few tests for the main success path and the important 401/403 cases, not every edge case. Skip race conditions, rate limits and rare input problems unless I ask. Don't add features, endpoints or checks I didn't ask for; ask first. Keep plans and reports short.

## Commands
- Start everything: `docker compose up`
- Frontend dev server: `cd frontend && npm run dev`
- Backend dev server: `cd backend && npm run dev`
- Database migration: `cd backend && npx prisma migrate dev`
- View data: `cd backend && npx prisma studio`
- Backend tests: `cd backend && npm test`
- Test users: `cd backend && npx prisma db seed`
