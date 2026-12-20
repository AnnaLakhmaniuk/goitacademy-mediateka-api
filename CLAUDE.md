# Mediateka API

REST API for a personal list of books, movies, series and games. Express 5, Prisma 7 + SQLite, Zod 4, TypeScript run natively by Node 24 (no build step).

## Docs

- `PRD.md`: read before you change product behavior, a business rule, or an endpoint. Its open questions are the user's to decide: ask, keep the current behavior meanwhile.
- `ROADMAP.md`: read before you choose the next task, and when you start or finish a roadmap task.
- `specs/`: one spec per feature. Read the feature's spec before you implement or change that feature.
- `docs/openapi.yaml`: the API description behind the Swagger UI page at `/docs`. When an endpoint changes (path, parameters, body, responses or a rule), update `docs/openapi.yaml` in the same commit.

## Checks

Run all three after a change; all pass on the clean tree:

- `npm run typecheck`
- `npm run lint`
- `npm run format:check` (fix with `npm run format`, which rewrites files)

## Reuse these

- **Validation**: `validate({ body, query, params })` in `src/middleware/validate.ts`. Parsed body replaces `req.body`; parsed query and params land in `res.locals.query` / `res.locals.params` (type them as in `src/media/media.controller.ts:11-12`).
- **Schemas**: build on `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `mediaIdParamsSchema` in `src/media/media.schema.ts`. Enums come from `generated/prisma/enums.ts`. Request bodies use `z.strictObject`.
- **Auth**: `authenticate` middleware, then `getAuthUser(res)` for the current user. Session cookie: `readSessionToken`, `setSessionCookie`, `clearSessionCookie` (all in `src/middleware/authenticate.ts`). Token hashing: `hashToken` in `src/helpers/hash-token.ts`.
- **Errors**: throw `createError(status, message)` from `http-errors`, or a `ZodError`; `errorHandler` (`src/middleware/error-handler.ts`) turns them into `{ message, errors? }`. Express 5 forwards rejected promises, so async handlers just throw.
- **Status and rating**: every write that touches `status` or `rating` goes through `applyCompletionRule` (`src/media/completion-rule.ts`).
- **Media responses**: select with `mediaSelect` (`src/media/media.service.ts:13`) so `userId` stays out of responses.
- **Config**: read `env` from `src/config/env.ts`. A new variable goes into `envSchema` and `.env.example`.

## Pitfalls

- Scope every media query by `{ id, userId }`. Another user's item answers 404, exactly like a missing one.
- Imports carry the `.ts` extension. Node strips types, so use only erasable syntax: union types and `as const` objects in place of TS `enum`, `namespace` and constructor parameter properties.
- `generated/` and `*.db` are gitignored. A change to `prisma/schema.prisma` needs a new migration and a regenerated client: ask the user before running `prisma migrate`, `prisma generate`, the seed or `npm run db:reset` (it wipes `dev.db`).
- `rating` is optional, not nullable: a client cannot send `null` to clear it.
- `updateMediaSchema` refines "at least one field"; its `when` guard skips that check when other issues exist. Keep the guard when you add fields.
- `listMediaQuerySchema` and `mediaIdParamsSchema` use `z.object` and drop unknown keys; body schemas reject them with 400.
