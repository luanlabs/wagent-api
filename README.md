# wagent-api

REST API for **wagent**, a Stellar-based payment service. It handles merchant
accounts, API-key authentication, payment orders, supported tokens, currency
conversion, JWT auth with optional TOTP two-factor, and transactional email.

## Tech stack

- **Runtime:** Node.js 20+ (Docker image uses Node 24 LTS), TypeScript 5.9
- **Web:** Express 4
- **Database:** MongoDB via Mongoose 9
- **Auth:** JWT (`jsonwebtoken`), bcrypt password hashing (`bcryptjs`), TOTP 2FA (`speakeasy`)
- **Validation:** Zod
- **Stellar:** `@stellar/stellar-sdk` (address validation)
- **Email:** Nodemailer (SMTP)
- **Logging:** Bunyan
- **API docs:** Swagger / OpenAPI (`swagger-jsdoc` + `swagger-ui-express`)

## Prerequisites

- Node.js **>= 20** and npm
- A running **MongoDB** instance (local or remote)

## Getting started (local development)

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env
#    then edit .env and fill in real values (see Environment variables below)

# 3. Start MongoDB (any local instance works), e.g. via Docker:
docker network create wagentapi # once, if it does not already exist
docker compose up -d mongo-wagent
#    set DB_URI=mongodb://localhost:27016 in .env for this Compose database

# 4. Run in watch mode (recompiles + restarts on change)
npm run dev
```

The server listens on `PORT` (default `5000`). Environment variables are loaded
from `.env` automatically (via `dotenv`) and validated on startup — the process
exits immediately if a required variable is missing.

## npm scripts

| Script                 | Description                                           |
| ---------------------- | ----------------------------------------------------- |
| `npm run dev`          | Watch-compile (`tsc --watch`) and restart via nodemon |
| `npm run build`        | Compile TypeScript to `dist/`                         |
| `npm start`            | Run the compiled app (`node dist/index.js`)           |
| `npm run typecheck`    | Type-check without emitting                           |
| `npm test`             | Build and run logger and HTTP route tests             |
| `npm run lint`         | Lint with ESLint (flat config)                        |
| `npm run lint:fix`     | Lint and auto-fix                                     |
| `npm run format`       | Format with Prettier                                  |
| `npm run format:check` | Check formatting without writing                      |

## Build & run for production

```bash
npm ci
npm run build
NODE_ENV=production npm start
```

Logs always go to stdout, including in production. Production also writes the
same logs to `LOG_FILE_PATH`. HTTP request logs include the method, route template,
status, duration and request ID. Request bodies, headers, query strings and URL
tokens are excluded from these request logs.

`npm test` uses a temporary MongoDB instance with fresh data. Install `mongod`
locally, or set `MONGOD_BIN` to its executable path. Blux and SMTP are simulated;
tests never use the configured application database or send real emails.

## Docker

The API and MongoDB are defined together in `compose.yaml`, with MongoDB 7.0 as
the default for a fresh install. The API waits for MongoDB's health check before
starting. Both use the external `wagentapi` network, which is also shared with
the transaction monitor.

Set `LOG_DIRNAME` and `LOG_FILENAME` in `.env` if needed. They default to `./logs`
and `api.log`.

```bash
# 1. Create the shared network once
docker network create wagentapi

# 2. Prepare the API log directory (use LOG_DIRNAME if customized)
mkdir -p ./logs
sudo chown 1000:1000 ./logs

# 3. Pull MongoDB, then build and start both services
docker compose pull mongo-wagent
docker compose up -d --build
```

If upgrading from the separate MongoDB Compose file, follow the data migration
below before running these commands.

The image is a multi-stage build on `node:24-alpine`, runs as the non-root
`node` user, ships only production dependencies, and defines a `HEALTHCHECK`
against `/health`.

Notes:

- Because the API runs as a **non-root** user, the host directory mounted for
  logs (`LOG_DIRNAME`) must be writable by UID `1000` (the `node` user).
- `swagger-jsdoc` reads its annotations from the TypeScript sources at runtime,
  so `src/swagger/**` is included in the runtime image on purpose.

### Deploying the API with an existing database

Set `NODE_ENV=production` and keep `DB_NAME` pointed at the database with the
existing accounts. Use the same `JWT_SECRET` to preserve existing signed sessions.
Set the server's `BLUX_APP_ID` and `BLUX_APP_SECRET` for the same Blux project
the frontend uses. The configured log directory and any existing log file must
be writable by the container user (UID `1000`).

Back up the existing database before the upgrade. Check the running MongoDB
image and its data mount on the VPS:

```bash
docker inspect mongo-wagent --format '{{.Config.Image}} {{json .Mounts}}'
```

If MongoDB is already running on the VPS, run this from the existing API
Compose project. It rebuilds and replaces only the API container.

```bash
docker compose up -d --build --no-deps --wait wagent-api
```

For a new VPS using restored MongoDB files, set `MONGO_IMAGE` to the image
version that wrote the backup and `MONGO_DATA_DIR` to the existing directory
containing the restored `/data/db` files. MongoDB Community Edition does not
support an in-place 8.0 to 7.0 binary downgrade.
[MongoDB downgrade policy](https://www.mongodb.com/docs/v8.0/release-notes/8.0-downgrade/)

The API checks the user indexes before serving requests. It upgrades the old
email index so Blux accounts without email can sign in. If older data contains
two stores with the same Stellar address, resolve which store owns that address
before deploying. The old version allowed duplicate addresses, and each address
can identify only one store in the current sign-in flow. To count duplicate
address groups, replace `YOUR_DB_NAME` with the existing database name:

```bash
docker exec mongo-wagent mongosh --quiet YOUR_DB_NAME --eval \
  'db.users.aggregate([{$group:{_id:"$address",count:{$sum:1}}},{$match:{count:{$gt:1}}},{$count:"duplicateAddressGroups"}]).toArray()'
```

After deployment, sign in with an existing merchant and confirm the store name,
API key and transaction history match the old account. Existing records are
linked when the Blux wallet matches the stored Stellar address. An email match
alone cannot establish ownership of the old store.

### Existing MongoDB container

The old file mounted the host data directory at `/data/db/data`, but MongoDB
stores its database at `/data/db` by default. The combined file corrects this to
`~/storage/mongodb/data:/data/db`. If the old container has data, it may be in an
anonymous Docker volume instead of the host directory.

Before recreating the old container, stop it and inspect its mounts:

```bash
docker stop mongo-wagent
docker inspect mongo-wagent --format '{{json .Mounts}}'
```

If it contains existing data, copy `/data/db` to a new backup directory while the
container is stopped:

```bash
mkdir -p ~/storage/mongodb/backup-before-merge
docker cp -a mongo-wagent:/data/db/. ~/storage/mongodb/backup-before-merge/
```

Verify the backup and restore it to the directory configured as `MONGO_DATA_DIR`
with the matching `MONGO_IMAGE`. Keep the backup and old volume until the API
connects and the expected records are confirmed. If the old container never
initialized and has no data, skip the restore.

After checking or restoring the data, remove only the old container so Compose
can recreate it under the combined project:

```bash
docker rm mongo-wagent
docker compose pull mongo-wagent
docker compose up -d --build
```

## Environment variables

All variables are documented in [`.env.example`](./.env.example). The required
ones are validated at startup in [`src/config/envs.ts`](./src/config/envs.ts).
Highlights:

| Variable                   | Required | Purpose                                            |
| -------------------------- | -------- | -------------------------------------------------- |
| `PORT`                     | yes      | HTTP port                                          |
| `NODE_ENV`                 | yes      | `development` or `production`                      |
| `DB_URI`, `DB_NAME`        | yes      | MongoDB connection                                 |
| `JWT_SECRET`               | yes      | Signs 30-day JWTs — use a long random value        |
| `EMAIL_USER`, `EMAIL_PASS` | yes      | SMTP credentials (smtp.hostinger.com:587)          |
| `FRONTEND_URL`             | yes      | Base URL for email links                           |
| `PAYMENT_URL`              | yes      | Base URL returned for created orders               |
| `SWAGGER_API_URL`          | yes      | Server URL shown in Swagger UI                     |
| `LOG_FILE_PATH`            | yes      | Log file used in production                        |
| `ADMIN_PASSWORD`           | yes      | Currently required but unused (vestigial)          |
| `CORS_ORIGIN`              | no       | Comma-separated allowlist; defaults to all origins |

## API documentation

Interactive Swagger UI is served at:

```
GET /swagger
```

Two authentication schemes are used:

- **`apiKeyAuth`** — an `apiKey` request header (merchant API key). Used by
  `POST /orders`.
- **`bearerAuth`** — `Authorization: Bearer <JWT>`. Used by the authenticated
  user/admin endpoints.

## Health check

```
GET /health  ->  { "status": "ok", "db": "connected", "uptime": <seconds> }
```

Returns `200` while the process is responsive. Docker's `HEALTHCHECK` also
requires the `db` field to report `connected`.

## Project structure

```
src/
  config/        env validation, db, logger
  constants/     static config (tokens, currencies, dates, email)
  middlewares/   auth, api-key, admin, validation, response envelope, asyncHandler
  models/        Mongoose models (User, Order, Token, Transaction, ...)
  routes/        HTTP route handlers (orders, tokens, users, users/auth, swagger)
  swagger/       OpenAPI JSDoc annotations (read at runtime)
  templates/     HTML email templates
  utils/         helpers (jwt, email, currency conversion, authenticator, ...)
  index.ts       app bootstrap
```

## Known limitations

These are pre-existing behaviours intentionally left unchanged. Review before
relying on them:

- **`src/utils/contract/getTransactionDetails.ts` is a stub** (returns hardcoded
  values) and is not imported anywhere.
- **Public payment endpoints have no JWT auth by design:** `GET/PUT/DELETE
/orders/:id` and `PUT /users/subscription` are reachable with only an order id
  / capability token, which the public payment page relies on. If you need to
  lock these down, do so deliberately and update the payment frontend.
