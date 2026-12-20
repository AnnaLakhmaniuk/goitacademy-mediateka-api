# Filter the media list by type

Roadmap task: filter the media list by type.

## Goal

A user sees only their own items of one type (book, movie, series or game), without losing the status filter or pagination of the list.

## Behavior

Done when:

1. `GET /media` filters by type only when the client asks for it. Without that request, the list holds items of all types, as today.
2. The client asks for one type per request: `book`, `movie`, `series` or `game`.
3. The type filter works together with the status filter: the list holds only items that match both.
4. The type filter works together with rating sort: the matching items are ordered as rating sort orders them today.
5. The type filter works together with pagination: the page limits behave as they do today, and `totalItems` and `totalPages` count only the items that match the filter.
6. An unknown type value answers 400 with the allowed values, the same as an invalid `status` or `page`.
7. The response keeps its current shape (`items`, `page`, `perPage`, `totalItems`, `totalPages`) and does not state which type filter was applied.
8. `PRD.md` records the type filter (the List feature and open question 6) in the same commit as the code.

## Edge cases

- Type values are case-sensitive: `Book` answers 400, the same as `film`.
- An empty value (`?type=`) counts as an absent parameter: the list holds items of all types.
- When no item matches the filter, the list is empty and `totalItems` is 0.
- A page after the last one has no items, as today.
- Another user's items never appear, whatever the filter (`PRD.md`, rule 2).

## Out of scope

- A filter by several types in one request.
- Search by title (the other half of `PRD.md`, open question 6).
- Any change to how an empty `?status=` behaves.
- A decision on unknown query parameters (`PRD.md`, open question 7): they stay ignored.
- Any change to the set of types.

## Open questions

None.
