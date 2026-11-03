# Password reset with a 6-digit code

Branch `feat/password-reset`. Backend only, no migration.

- The contract changed from a reset link with a token to a 6-digit emailed code (`docs/api.md`, open question 12
  resolved). The forgot-password page becomes two steps: email, then code and new password.
- `POST /auth/forgot`: only a verified account gets a code (`sendResetCode`). Unknown, unverified, or within 60
  seconds of the last code: nothing is sent, same `202`.
- `POST /auth/reset` `{ email, code, newPassword }`: `checkCode` (expiry, 5 tries) then `resetPassword`, which uses
  up the code and sets the password in one transaction, only for a verified account.
- The reset code lives in `EmailVerification`, like the registration code. A verified account has no registration
  code left, so a reset code can't verify an account and a registration code can't reset a password.
- Tests: `backend/test/password-reset.test.js`.

## Postman guide

**Setup:** the backend running (`docker compose up --build`). Use a demo student, e.g. Fajar. Afterwards,
`npx prisma db seed` (or restarting the backend container) gives him back `demo-password-123`.

**1. `POST {{baseUrl}}/auth/forgot`**, body `{"email":"fajar@mail.ugm.ac.id"}`

| Case | Change | Expect |
| --- | --- | --- |
| Not an email | `{"email":"hello"}` | `400 VALIDATION_ERROR` |
| Unknown email | `{"email":"nobody@mail.ugm.ac.id"}` | `202`, same message, no email in Mailpit |
| Works | | `202`; Mailpit (http://localhost:8025) has "Your Artefak TA password reset code" |
| Again at once | Send again | `202`, but no second email |

**2. `POST {{baseUrl}}/auth/reset`**, body
`{"email":"fajar@mail.ugm.ac.id","code":"<code from Mailpit>","newPassword":"fajar-new-pass-1"}`

| Case | Change | Expect |
| --- | --- | --- |
| Wrong code | `"code":"000000"` | `400 INVALID_VERIFICATION_CODE`, `attemptsLeft: 4` |
| Short password | `"newPassword":"short"` | `400 VALIDATION_ERROR`, `details.newPassword` |
| Works | | `200`; logging in with `demo-password-123` is now `401`, with `fajar-new-pass-1` `200` |
| Code used twice | Send again | `400 INVALID_VERIFICATION_CODE` |
