# Postman collection

`artefak-ta.postman_collection.json` holds the main requests of `docs/api.md`, in demo order. It shows the main
paths working; the error cases are in the step guides in `docs/superpowers/plans/`.

## Before you run it

1. `docker compose up -d`
2. In `backend/`: `npx prisma db seed`, then `npm run dev`

## Import and run

1. In Postman: **Import** → **File** → pick `artefak-ta.postman_collection.json`.
2. Right-click the collection → **Run collection** → **Run Artefak TA**. All requests should pass.

You can also send the requests one by one, top to bottom. Every login saves its token, and every request that
creates something saves its id, in the collection's **Variables** tab. No environment is needed.

From the command line: `npx newman run docs/postman/artefak-ta.postman_collection.json`

## What it does

| Folder | As | What |
| --- | --- | --- |
| 1. Log in | Maya, Rizky, Sari, Dimas | Saves `mayaToken`, `adminToken`, `facultyToken`, `demoToken` |
| 2. Register and verify | A new student | Registers `student<time>@mail.ugm.ac.id`, reads the code from Mailpit's API, verifies, logs in, fills in the profile |
| 3. Upload flow | The new student | Draft, upload link, PUT straight to MinIO (checks it's stored encrypted, `AES256`), submit |
| 4. Admin review | Rizky, then the student | Stats, queue, open, view the PDF, send back, edit the title, upload a new PDF and replace the old one, submit again with a change note, verify (saves `code`), audit log (checks `FILE_REPLACED` and the note) |
| 5. Faculty | Sari | Checks the new code, revokes it, then sees both in her check history |
| 6. Repository (logged in) | Dimas, Sari | Search (`401` without a token), Maya's `PUBLIC` thesis and its PDF as Dimas, Laras's `INTERNAL` one as Sari (viewing it without a token is `401`). Each PDF check looks for `application/pdf`, `inline` and `no-store` |

Each run leaves one new student with one revoked submission in the database. They don't affect the demo data. To
remove them, delete them in `npx prisma studio`.

`baseUrl` (`http://localhost:3000`) and `mailpitUrl` (`http://localhost:8025`) are collection variables, if the
ports ever change.
