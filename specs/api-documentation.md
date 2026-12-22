# API documentation

Roadmap task: an OpenAPI description in `docs/openapi.yaml` and a Swagger UI page.

## Goal

A client of the API learns every endpoint, its input, its responses and the rules behind them from one page, without reading the code, and can try each request from that page.

## Behavior

Done when:

1. `GET /docs/` serves a Swagger UI page built from `docs/openapi.yaml`. `GET /docs` redirects to it with 301.
2. `GET /docs/openapi.yaml` serves the raw OpenAPI description.
3. Both addresses answer without a session.
4. In `development` and `test`, both addresses work. In `production`, both answer 404 `{"message":"Route not found"}`, the same as any unknown route.
5. The description covers all 9 endpoints: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /media`, `POST /media`, `GET /media/{id}`, `PATCH /media/{id}`, `DELETE /media/{id}`.
6. Each endpoint lists its path and query parameters, its request body, and every response it returns: success and each error status (400, 401, 404, 409 where they apply).
7. Each error response shows the body shape `{ message, errors? }`.
8. Each endpoint with a request body has a request body example. No endpoint has a response example.
9. Each of these rules appears as one sentence on the field or endpoint it governs:
   - A rating is allowed only when the status is `completed`.
   - The server sets `completedAt`; a client cannot send it.
   - When an item leaves `completed`, its rating and `completedAt` are cleared.
   - Another user's item answers 404, the same as a missing item.
10. "Try it out" works for every endpoint. A `POST /auth/login` sent from the page gives a session that later requests from the page use.
11. `README.md` names the docs address, `http://localhost:3000/docs`.
12. `CLAUDE.md` has the rule: when an endpoint changes, update `docs/openapi.yaml` in the same commit.

## Edge cases

- A request from the page to `/media` or `GET /auth/me` without a session shows the real 401 response.
- `POST /auth/logout` from the page ends the session; later requests from the page answer 401.
- "Try it out" changes real data in the database of the current environment.
- The description states the documented API as it behaves today, including limits from the PRD: a title is 1 to 100 characters after trimming, a page holds 1 to 100 items with 20 by default, the list is newest first, a password has at least 8 characters, emails are case-insensitive.

## Out of scope

- Any change to API behavior. Behavior that looks wrong while writing the description is reported as a finding and left as it is.
- Decisions on the open questions in `PRD.md`.
- Documentation in `production`.
- API versioning.

## Decisions

The user decided these on 2026-12-22:

- Current behavior on open `PRD.md` questions is described and marked as subject to change: "current behavior; may change: open question in PRD". Examples: an unknown query parameter is ignored; a completed item's rating cannot be removed without changing the status; duplicate titles are allowed.
- When `NODE_ENV` is not set, the server runs as `development` and the docs are visible. Only `production` hides them.
- Only the `POST /auth/login` example uses the demo user (`demo@example.com`). The `POST /auth/register` example uses another address (`new-user@example.com`), so "Try it out" does not answer 409.
- Other paths under `/docs`: `/docs` redirects with 301 to `/docs/`, which serves the page. The page's own files (CSS, JS, icons) are served. Any other path, such as `/docs/anything`, answers 404 `{"message":"Route not found"}`.
- The page works without internet access: the server serves every Swagger UI file itself, with no CDN.
- No automated check compares `docs/openapi.yaml` with the real endpoints. The `CLAUDE.md` rule is enough.

## Open questions

None.
