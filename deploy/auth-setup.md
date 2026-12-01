# Auth setup

This page covers the settings the server needs for sign-in. The server refuses to start when a
required setting is missing or breaks a rule. Email sign-in is retired: production offers GitHub
and Google OAuth, passkeys for an existing account, and the optional demo account. Values come
from the host environment. Never write them into this repository, into `.env` files that are
committed, or into logs.

## Settings

| Variable | Purpose |
|---|---|
| `APP_ENV` | `production` (default in Compose) or `development`. Development allows `http` on localhost and the log mail transport. |
| `PUBLIC_BASE_URL` | The site origin, for example `https://counterspell.example`. Every link and callback URL is built from it. |
| `SESSION_SECRET` | A random secret of at least 32 characters. It keys the rate-limit HMACs. |
| `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET` | GitHub sign-in. Both are needed to turn GitHub on. |
| `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | Google sign-in. Both are needed to turn Google on. |
| `MAIL_TRANSPORT`, `RESEND_API_KEY`, `MAIL_FROM`, `EMAIL_DAILY_CAP` | Legacy mail settings. Email sign-in is retired, so production does not set these. |
| `DEMO_ACCOUNT_EMAIL`, `DEMO_ACCOUNT_PASSWORD` | The demo account. Both are needed to turn it on. The password is 16 characters or more. Omit both to keep the server OAuth-only. |
| `DEMO_RESET_HOUR_UTC` | The hour (0 to 23) when the demo data resets each day. |

`docker-compose.yml` passes each of these to the `server` service only. The `judge` service receives
none of them.

## OAuth app registration

Register one OAuth app per provider. Use these callback URLs, where the origin is `PUBLIC_BASE_URL`:

- GitHub: `${PUBLIC_BASE_URL}/api/auth/oauth/github/callback`
- Google: `${PUBLIC_BASE_URL}/api/auth/oauth/google/callback`

Each provider uses one callback URL for both sign-in and linking. The stored flow decides which one
runs.

## Resend

Email sign-in is retired, so production does not send sign-in mail and does not need a Resend
domain. Leave the mail variables unset.

## Demo account

Set `DEMO_ACCOUNT_EMAIL` and `DEMO_ACCOUNT_PASSWORD`. The server seeds the account at start-up and
resets its data each day at `DEMO_RESET_HOUR_UTC`. The demo account cannot link providers, change its
credentials or delete itself. The credentials go only in the private field of the external submission
form.

## Checks after deploy

- `GET /api/auth/config` lists only the enabled providers and the demo flag. `email.magic_link` and `email.password` stay false.
- When the demo account is enabled, the login page shows "Use the demo account" and `POST /api/auth/login` accepts that email and password.
- A cross-site `POST` to `/api/auth/logout` is refused with `403`.
