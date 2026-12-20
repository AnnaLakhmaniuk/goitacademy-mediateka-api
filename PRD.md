# Mediateka API: Product Requirements

## Product

Mediateka is a REST API where a person keeps a personal list of books, movies, series and games they plan to consume, are consuming, or have finished. There is no frontend: clients call the API directly.

**Users**: each account is one person keeping their own list. Users never see each other's items.

## Features

- **Account**: register with email and password, log in, log out, see the current user. Login starts a session held in an httpOnly cookie.
- **Media items**: create, read, update and delete own items. An item has a title, a type (book, movie, series, game), a status (planned, in progress, completed), an optional rating and a completion date.
- **List**: own items, newest first or by rating, paginated, optionally filtered by status.

## Business rules

Confirmed by the product owner:

1. Each user is one person with a personal list of books, movies, series and games.
2. Users never see each other's items.
3. A rating is an integer from 1 to 5.
4. Only completed items have a rating.
5. There are no other product rules or features.

Implemented in code (current behavior, not separately confirmed):

6. A new item is `planned` unless a status is given.
7. A rating sent for an item that is not completed is rejected.
8. An item gets its completion date when it becomes completed. It keeps that date, and its rating, while it stays completed.
9. When an item leaves `completed`, its rating and completion date are cleared.
10. Another user's item behaves as if it does not exist (404).
11. A title is 1 to 100 characters after trimming.
12. Emails are case-insensitive (stored in lower case) and unique. A password has at least 8 characters.
13. A session lasts 7 days.
14. The list is ordered newest first; a page holds 1 to 100 items, 20 by default. On request (`sort=rating`), it is ordered by rating, highest first by default or lowest first (`order=asc`); items without a rating come last, and equal ratings are ordered newest first.

## Open questions

The product owner has not decided these. Keep the current behavior until they do.

1. Can a user remove the rating from a completed item without changing its status? Currently no.
2. Can a user set the completion date manually (for example, "finished last year")? Currently no: the server sets it.
3. When an item leaves `completed`, should its rating and completion date be cleared? Currently yes.
4. Can a user have two items with the same title and type? Currently yes.
5. Is 100 characters the right title limit?
6. Does the list need filtering by type or search by title? Currently only a status filter. Sort order: decided, the list can be sorted by rating (rule 14).
7. Should an unknown query parameter be ignored or rejected with 400? Currently ignored.
8. Are account and session features needed: password change, account deletion, logout from all devices, a different session length?
