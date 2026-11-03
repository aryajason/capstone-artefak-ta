# Artefak TA Repository

UGM DIKE capstone. Students upload their thesis (TA) artifacts, an admin verifies them, the student gets a
confirmation code by email, and Admin Fakultas checks that code.

The plan is in [docs/plan.md](docs/plan.md), the API contract in [docs/api.md](docs/api.md), and what's done
and what's next in [docs/progress.md](docs/progress.md).

## Run the frontend in GitHub Codespaces

No installs needed on your own computer.

1. On the repo's GitHub page, click **Code** → **Codespaces** → **Create codespace on main**.
2. Wait until setup finishes. It installs the frontend's packages for you (`npm ci`), which takes a minute or two.
3. In the Codespace terminal, run:

   ```sh
   cd frontend
   npm run dev
   ```

4. The app opens in a new browser tab. If it doesn't, open the **Ports** tab, find port **5173**, and click the
   globe icon.
5. Log in with one of the buttons under "Log in as a fake user".

Notes:
- Only the frontend runs in Codespaces. The backend and Docker services don't, but the frontend doesn't need
  them yet (it uses a fake login).
- If someone added packages after your Codespace was made, run `npm ci` in `frontend/` again.
- Port 5173 is private: only you can open the link. To show someone, right-click the port in the **Ports** tab
  → **Port Visibility** → **Public**.
- Stop the dev server with `Ctrl+C`. Stop the Codespace when you're done (GitHub's free hours are limited):
  **Code** → **Codespaces** → **…** → **Stop codespace**.

## Run everything on your own computer

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) running, and Node.js for the frontend.

1. Start the backend and its services with one command:

   ```sh
   cp .env.example .env
   docker compose up --build
   ```

   This starts the database, file storage (MinIO), the mail inbox (Mailpit) and the backend. The backend sets up
   the database and adds the test users and demo data by itself. It's ready when the log says
   `Backend running on http://localhost:3000`.

2. In a second terminal, start the frontend:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

| What | Where |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend health check | http://localhost:3000/health |
| Emails (Mailpit) | http://localhost:8025 |
| Files (MinIO console) | http://localhost:9001 |

Demo logins and confirmation codes to try are in
[docs/superpowers/plans/2026-11-03-stats-demo-seed.md](docs/superpowers/plans/2026-11-03-stats-demo-seed.md).
A Postman collection is in [docs/postman/](docs/postman/README.md).

Notes:
- Every `docker compose up` resets the demo data, so a code revoked while practising comes back. Anything else you
  created stays.
- `Ctrl+C` stops everything. `docker compose down` removes the containers but keeps the data.
- After pulling new backend code, keep `--build` so the backend image is rebuilt.

### Backend development

To change backend code with automatic reload, run the services in Docker and the backend on your computer:

```sh
docker compose up -d postgres minio mailpit
cd backend
cp .env.example .env   # first time only
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Tests: `cd backend && npm test` (needs the Docker services running).
