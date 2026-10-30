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

See "How to run (fresh clone)" in [docs/progress.md](docs/progress.md).
