# Kori — Korean Learning Buddy 🇰🇷

Telegram-native Korean learning for Indonesian speakers. No web app or frontend is required. All learner messages, lessons, feedback, settings and admin reports are in Bahasa Indonesia, with Hangul and Indonesian translations.

The course has 21 lessons across three modules covering Korean basics, daily life and workplace communication. Each module ends with a 10-question review. Learners practice through multiple choice, translation and Hangul typing. The bot saves their place, awards XP and streaks, and schedules vocabulary reviews. It also includes 30 unofficial EPS-TOPIK questions, five prepaid AI scenarios with a daily limit, optional local-time reminders, admin analytics, and subscription and payment records.

## Requirements and database choice

- Node.js 22.12+ and **npm**.
- A Telegram bot token from BotFather.
- MongoDB replica set: MongoDB Atlas or a locally installed MongoDB server.
- An OpenAI API key to enable conversations. Without it, all deterministic activities work and AI mode explains that it is unavailable.

MongoDB is used throughout, including onboarding and analytics, through the official **`mongodb` Node.js driver**. Typed documents, native collection queries and BSON `ObjectId` values are defined in `src/database`; there is no ORM or client generation step. Multi-document workflows use [MongoDB transactions](https://www.mongodb.com/docs/drivers/node/current/crud/transactions/), which require a replica set or sharded cluster. `npm run db:migrate` creates collections and reconciles unique, query and TTL indexes without deleting data.

## Local setup

Prepare MongoDB before starting the bot. For Atlas, use its authenticated `mongodb+srv://.../kori?...` connection URI as `DATABASE_URL`, include the database name, and allow your application's network to connect. For a local server, follow the replica-set setup below and use the URI from `.env.example`.

```sh
npm ci --ignore-scripts
cp .env.example .env
# Fill TELEGRAM_BOT_TOKEN and DATABASE_URL.
# Optionally fill OPENAI_API_KEY and ADMIN_TELEGRAM_IDS.
npm run db:deploy
npm run dev
```

### Optional local MongoDB setup

Install MongoDB Community Server and `mongosh` for your operating system. With port 27017 available, run the database in a separate terminal from the project root:

```sh
mkdir -p .local/mongodb
mongod --dbpath .local/mongodb --replSet rs0 --bind_ip 127.0.0.1 --port 27017
```

Initialize the replica set once, from another terminal:

```sh
mongosh 'mongodb://localhost:27017' --eval 'rs.initiate({_id: "rs0", members: [{_id: 0, host: "localhost:27017"}]})'
mongosh 'mongodb://localhost:27017' --eval 'db.hello().isWritablePrimary'
```

Wait until the second command returns `true` before running `npm run db:deploy`. On subsequent launches, start `mongod` with the same data directory; do not initialize the replica set again. `.local/` is ignored by Git. This unauthenticated localhost database is for development only; use an authenticated replica set with TLS for production.

Open the bot in a private Telegram chat and send `/start`. A beginner starts lesson one immediately after the three onboarding answers. Users familiar with Hangul can skip it, then return to the skipped lesson after the rest of the course. The optional reminder prompt appears after the first completed learning activity, keeping the initial onboarding short. Reminders are also available in settings.

## Configuration

| Variable | Required/default | Purpose |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | Required | BotFather token; server only |
| `DATABASE_URL` | Required | MongoDB replica-set URI with database name |
| `OPENAI_API_KEY` | Required for AI only | Empty disables AI gracefully |
| `OPENAI_MODEL` | `gpt-4.1-mini` | Configurable Responses-compatible model; verify availability in your account |
| `ADMIN_TELEGRAM_IDS` | Empty | Comma-separated numeric Telegram user IDs |
| `DEFAULT_TIMEZONE` | `Asia/Jakarta` | New-user timezone and fixed analytics cohort timezone |
| `AI_QUOTA_TIMEZONE` | `Asia/Jakarta` | Fixed quota day; user timezone changes cannot reset the quota |
| `DAILY_AI_MESSAGE_LIMIT` | `100` | Daily reserved/successful AI turns per user |
| `AI_MAX_OUTPUT_TOKENS` | `450` | Output budget per provider request |
| `AI_INPUT_USD_PER_MILLION` | Unset | Optional input token price for cost estimates |
| `AI_OUTPUT_USD_PER_MILLION` | Unset | Optional output token price for cost estimates |
| `ENABLE_PREMIUM` | `false` | Enables subscription entitlement evaluation; independent of prepaid AI credits |
| `DEFAULT_REMINDER_TIME` | `19:00` | Local time for new users |
| `REMINDER_GRACE_MINUTES` | `30` | Bounded catch-up window after reminder time |
| `PORT` | `3000` | Health server port |
| `NODE_ENV`, `LOG_LEVEL` | `development`, `info` | Runtime and logging |

Keep the two reporting/quota timezones stable after launch; changing them changes calendar boundaries. User-specific IANA timezones and reminder times can be changed through the bot. User timezone changes are limited to once per 24 hours. Keep secrets in your local `.env` or deployment environment variables, never in the repository.

## Commands

| npm command | Purpose |
| --- | --- |
| `npm run dev` | Local polling with source watch |
| `npm run db:migrate` | Create collections and reconcile MongoDB indexes |
| `npm run db:seed` | Upsert validated curriculum without resetting learning progress |
| `npm run db:deploy` | Run index migration and curriculum seed |
| `npm run content:validate` | Validate deterministic content |
| `npm test` | Database-independent domain/service tests |
| `npm run typecheck` | Optional TypeScript checking |
| `npm run build` | Compile production files |
| `npm start` | Run compiled bot |

Telegram commands: `/start`, `/menu`, `/settings`, `/balance`, `/paysupport`, `/help`, `/privacy`; `/stats` is restricted to IDs in `ADMIN_TELEGRAM_IDS`. The six main activities are also on a persistent reply keyboard. Leaving an activity preserves its state; reopening that activity resumes it. Each user can have a suspended lesson, review and exam, but only the selected activity accepts answers.

## Production and Railway

On a server with Node.js and npm, configure the environment variables and run:

```sh
npm ci --ignore-scripts
npm run build
npm run db:deploy
NODE_ENV=production npm start
```

For Railway, connect this repository and use the **Railpack** builder with Node.js. Configure the environment variables, including `NODE_ENV=production`, and connect an authenticated MongoDB replica set. Set the build command to `npm run build`, the pre-deploy command to `npm run db:deploy`, the start command to `npm start`, health-check path to `/health`, health-check timeout to 120 seconds, and replicas to **1**. Enable restart-on-failure and disable sleeping/serverless operation. A standalone Railway Mongo instance without replica-set configuration is insufficient for MongoDB transactions. Vercel is unnecessary for this Telegram-only MVP.

Configure these settings in the Railway dashboard; [Railway supports custom build and start commands](https://docs.railway.com/builds/build-and-start-commands). For reproducible dependency installation, set `RAILPACK_NODE_NPM_INSTALL=npm ci --ignore-scripts` as described in the [Railpack Node.js documentation](https://railpack.com/languages/node).

Production uses **long polling**, not webhooks. Exactly **one replica per bot token** is supported. The process clears a previous webhook without discarding pending updates. A 45-second renewable MongoDB lease prevents overlapping pollers. Configure Railway deployment overlap to **0 seconds** and a draining period of at least **40 seconds** (`RAILWAY_DEPLOYMENT_OVERLAP_SECONDS=0`, `RAILWAY_DEPLOYMENT_DRAINING_SECONDS=40`). **Stop the previous worker before starting the replacement**, including on subsequent releases. Railway normally [stops the old deployment after the new one becomes active](https://docs.railway.com/deployments/deployment-teardown), so an ordinary overlapping rolling deployment will fail the lease/readiness check; this polling configuration requires a brief stop-and-start deployment. If the old worker crashed, the replacement may need to retry startup after the lease expires. Do not deploy a second token against the same database without namespacing user/update IDs first.

The bot responds to SIGTERM/SIGINT, stops polling and scheduled work, awaits active requests (up to a 30-second shutdown budget), releases its lease, and disconnects. `/health` checks worker readiness and database connectivity. No public inbound Telegram endpoint is required. Configure a restart policy and backups for the database.

## Project structure

```text
src/
  bot/                  grammY integration, rendering, keyboards, rate limiting
  config/               dotenv and validated configuration
  content/              Zod content schema, three lesson modules and 30 exam questions
  database/             native MongoDB collections, document types, indexes and seed
  modules/
    onboarding/         deterministic onboarding state machine
    lessons/            shared persistent lesson/review/exam activity engine
    exercises/          explicit answer validation
    vocabulary/         review scheduling
    gamification/       idempotent rewards and local-day streaks
    ai/                 tutor prompt, scenarios, quota and provider gateway
    reminders/          preference changes and delivery ledger
    analytics/          events, cohort calculations and /stats
    subscriptions/      subscription entitlement checks
    billing/            credit packs, Stars receipts and refunds
  services/             transactional dispatcher, settings, runtime lease
  utils/                timezones, Unicode normalization, safe logging
  index.ts              service composition and graceful lifecycle
scripts/database/       index migration and curriculum seed entry points
tests/                  domain and service tests with transactional memory adapter
```

MongoDB documents embed `UserSettings` and `UserLearningStats` inside each user. `ActivitySession` handles lessons, reviews and exam sessions. Attempts share `UserExerciseAttempt`; `UserVocabularyProgress.history` keeps the latest 20 results while attempts retain complete success/failure records. Exercises are typed content snapshots inside sessions, not an extra mutable collection. `AIConversation.messages` stores the latest 10 messages. This avoids redundant joins without sacrificing the unique constraints used by the learning flows.

### Updating an existing database

Collection names, content identifiers and BSON identifier types are preserved from the previous implementation. Keep the same `DATABASE_URL`, stop the old worker, install dependencies with `npm ci --ignore-scripts`, and run `npm run db:deploy` before starting the updated worker. The migration preserves compatible existing indexes regardless of their names and rejects incompatible index options. It never drops collections or resets learning progress. Existing database contents have not been migrated or verified as part of the local code changes; test the update against a backup before production rollout.

## Learning, correctness and extension points

- Lessons are deterministic TypeScript seed objects validated with Zod. Add new modules/lesson data in `src/content`, register them in the catalog and run the seed; the activity engine does not need new branches for additional lessons. Keep published content IDs stable. Sessions snapshot content to preserve active questions across content releases.
- New vocabulary becomes due after one local day. Correct reviews advance from 1 → 3 → 7 → 14 → 30 days; incorrect reviews reset to one day. Selection and feedback never call AI. Day 1 includes Hangul items, which are counted alongside vocabulary in the progress total.
- Correct lesson/exam question: +5 XP **once per content question for the lifetime of the account**. Correct review: +5 XP per word per reporting day. Lesson completion: +20 once. Review completion: +10 per reporting day. Exam completion: +15 per reporting day. More practice remains available without repeated completion rewards. Learned-word count is unique vocabulary IDs, including reviewed curriculum words only once.
- Streaks require a completed new lesson or due vocabulary review. Opening the bot, AI conversations, and exams do not advance streaks. A broken streak displays zero without needing a scheduled reset job. Skipped Hangul does not earn XP or count as completion.
- Every deterministic Telegram action commits its receipt, state, attempts, rewards and analytics in one transaction. Unique constraints and state/cursor checks prevent double awards. Transactions retry write conflicts. Receipts expire after seven days; long-lived reward and attempt constraints still prevent duplicate learning credit.
- Telegram delivery itself is outside the database transaction. A crash after commit may lose a response; reopening the activity restores it. A retried update may redisplay a response, but cannot award XP again. There is no claim of exactly-once Telegram delivery.
- AI quota is reserved transactionally **before** the provider call, which runs outside the DB transaction with a timeout and no SDK retries. A persisted claim prevents duplicate paid calls. Failed or abandoned requests return their quota once; an uncertain crash can still incur provider cost. Successful requests record input/output token usage. Temporary response cache expires after 48 hours. [OpenAI's conversation-state documentation](https://developers.openai.com/api/docs/guides/conversation-state) describes manual context and `store: false`, used here. Provider data policies remain separate from local storage settings.
- One routine reminder is claimed per user/local day before sending. Restarts never retry a claimed delivery. This intentionally favors avoiding duplicates: a crash or uncertain Telegram error may miss that day's reminder. Disabled/blocked users and users who already completed learning that day are skipped. Unblocking alone does not enable disabled reminders. Large-audience delivery queues and bulk campaign notifications are outside the MVP.
- New and existing accounts receive 100 credits once, enough for 20 text replies at 5 credits each. Scenario openings, authored lessons, reviews and exam practice are free. The daily AI limit resets at midnight in the configured quota timezone. Credits carry over. Failed or abandoned AI calls return the reservation.
- Use `/balance` to buy 1,000 / 2,500 / 5,000 credits for 100 / 250 / 500 Stars. Each confirmed charge or refund is applied once, including refunds received before the success update. Refunding spent credits can leave a negative balance. Payment support requests submitted through `/paysupport <details>` are stored in the `PaymentSupport` collection with the learner’s Telegram ID and report number for operator follow-up.
- Listening and timed mock exams are future activity types. This release contains text-only unofficial practice and makes no promise of passing EPS-TOPIK or obtaining employment.

## Analytics definitions

`DailyActivity` records an actual private user interaction, not a reminder send. Reporting uses `DEFAULT_TIMEZONE`. D1/D7 retention measures signup cohorts returning on exactly signup day +1/+7, and excludes cohorts whose target day has not completely ended. Empty/immature cohorts display unavailable, not a misleading 0%. `/stats` reports first-lesson conversion both per starter and per signup, all-time lessons/user, seven-day lessons/active user, users with at least three completions, successful AI messages and token counts.

Optional cost estimates use configured token prices and recorded successful responses. They are labeled estimates and exclude provider calls whose outcomes could not be persisted. If prices are absent or partially configured, the estimate is unavailable. At larger scale, replace the in-memory cohort projection in `/stats` with Mongo aggregation or precomputed reporting; the initial implementation is intended for an MVP user base.

## Verification and manual smoke test

Automated tests use an in-memory adapter for native MongoDB operations and a fake AI gateway. They cover onboarding, progression through all three lesson modules, Unicode answers, XP deduplication, streaks, due reviews, AI limits/refunds/history, restart recovery, reminders, admin permissions and cohort calculations. Database tests cover idempotent seeding, progress preservation and index reconciliation. The adapter checks that transactional operations receive their session. These tests do **not** establish real MongoDB transaction isolation, Telegram delivery, OpenAI credential validity or a successful production deployment.

The project was implemented without starting the bot, running `tsc`, or running a build, as requested by the repository owner. Before launch, perform these checks in your environment:

1. Start an actual replica set, run schema/index migration and seed twice, and verify both are idempotent.
2. `/start` with a fresh Telegram account; choose all three preferences. Confirm first-lesson entry and Indonesian text. Repeat `/start` and confirm no repeated onboarding.
3. Answer a question correctly and incorrectly. Tap an old answer twice. Confirm feedback, progress and a single XP award. Finish the lesson and check learned words and the optional reminder prompt.
4. Restart the worker during a question and during feedback. Resume via the menu. Verify position, explanation, XP and completion are preserved.
5. After lesson 7, tap the lesson 8 button or reopen **Belajar Hari Ini** with an account that finished the original course. Complete the reviews on days 14 and 21 and check the practice options after the final review. Try Hangul skip with a separate account and return to it after the course.
6. On the next day, review due words. Confirm correct/incorrect scheduling, streak growth and that no OpenAI request is used.
7. Complete an unofficial EPS practice session. Confirm score and accumulated exam statistics. Replaying activities must not farm completion XP.
8. Try all AI scenarios, malformed Korean, and 20 text replies. Confirm Indonesian correction, one follow-up question, credit exhaustion, Stars top-up and continued access to ordinary lessons. Simulate a provider failure and confirm the quota refund.
9. Set a near-future reminder time. Enable/disable it, restart around that minute, and verify at most one delivery. Block the bot and verify subsequent reminders are skipped.
10. Verify `/stats` with an authorized and unauthorized ID. D1/D7 should be unavailable until the cohort windows have elapsed. Ensure logs contain no tokens, connection strings or conversation text.
11. Deploy one worker, verify `/health`, SIGTERM behavior, DB backup configuration, and behavior when a second worker tries to acquire the lease.

Human review by a Korean/Indonesian language educator is recommended before a broad content launch. No external credentials were supplied with this repository, and no real Telegram/OpenAI calls are part of the automated tests.
