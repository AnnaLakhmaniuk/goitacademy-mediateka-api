# Sort the media list by rating

Roadmap task: sort the media list by rating.

## Goal

A user sees their own items ordered by rating, so the best or the worst rated items come first, without losing the status filter or pagination of the list.

## Behavior

Done when:

1. `GET /media` sorts by rating only when the client asks for it. Without that request, the list stays newest first, as today.
2. The client chooses the direction: highest rating first or lowest rating first. When the client asks for rating sort without a direction, the list is highest rating first.
3. Items without a rating come after all rated items, in both directions.
4. Items with the same rating are ordered newest first. The group of items without a rating is ordered newest first too.
5. Rating sort works together with the status filter and pagination: the filter and the page limits behave as they do today.
6. An unknown sort value or an unknown direction value answers 400 with the allowed values, the same as an invalid `status` or `page`.
7. An unknown query parameter is still ignored.

## Edge cases

- Only completed items have a rating (`PRD.md`, rule 4). With the status filter `planned` or `in_progress`, no item has a rating, so a rating-sorted list is newest first, the same as an unsorted list.
- A completed item without a rating goes to the end, with the unrated items.
- The order is the same on every request for the same data, so moving between pages neither repeats nor skips an item.
- A page after the last one has no items, as today.
- Another user's items never appear, in any order (`PRD.md`, rule 2).

## Out of scope

- Any change to the rating rules: a rating is an integer from 1 to 5, and only completed items have one (`PRD.md`, rules 3 and 4).
- A decision on unknown query parameters (`PRD.md`, open question 7): they stay ignored.

## Open questions

The user has not decided these:

1. What else is out of scope? The user declined to list it. Candidates: sort by other fields (title, completion date, type), sort by several fields at once, filter by type (a separate roadmap task).
2. Can the client choose the direction without rating sort, for example to get the default list oldest first? If not, does a direction alone answer 400 or get ignored?
3. Does an empty sort or direction value (for example `?sort=`) count as unknown and answer 400?
4. Should the response state which sort and direction were applied?
5. `PRD.md` open question 6 asks whether the list needs a choice of sort order. Should `PRD.md` record this task's answer, and when?
