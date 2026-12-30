# Library desk (Vue 3, iSPA Element)

> **This is a reference application written by an agent with full access to the library's documentation. It is not one of the applications of an independent benchmark, and it must not serve as an answer in a benchmark or be given to a measured agent as context.**

A lending desk for a small library: what needs doing today, lending, returns and renewals, books and readers. It uses the published packages only (`@ispa-tech/element-vue` and `@ispa-tech/element-tokens` 2026.12.22). There is no backend. A fake server in the browser answers after a short delay and keeps the data in `localStorage`. All books, people and addresses are invented.

## Run it

Node 22.12 or newer.

```sh
npm ci
npm run dev
npm run build                     # type check and production build
npm test                          # unit tests of the rules and the data
npx playwright install chromium   # once
npm run test:browser              # starts its own dev server on port 4471
```

## Screens

| Address | What it is for |
|---|---|
| `/` | Figures that lead to their list, loans that are overdue or due today with Return and Renew, recent activity. |
| `/lend` | Choose a reader, choose a book, check the dates, confirm. The reader's books are beside the form. Someone without a card is added on the spot and chosen. `?reader=` and `?book=` preselect. |
| `/loans` | Search by reader, card, title or ISBN. Views: on loan, overdue, due today, returned. After a return the focus is on the next loan, or back in the search for the next scan. |
| `/books` | Search, category and availability filters, add, edit, delete. "1 on loan" leads to who has the copy. |
| `/readers`, `/readers/:id` | Search and status filter, add and edit; account, books on loan, history, block and unblock. |

Search, filters, view and page are kept in the address.

## Rules

They are plain functions in `src/domain/rules.ts`; the screens ask them and the fake server enforces them. `tests/` covers each one.

1. Copies on the shelf are the copies minus the open loans, never below zero.
2. A book with open loans cannot be deleted, and its copies cannot be set below the open loans.
3. A blocked reader cannot borrow. A blocked reader can still return books.
4. A reader has at most 5 open loans.
5. The due date is after the borrow date and not before today. Dates are typed as DD/MM/YYYY, and a date that cannot be read stops the loan. A loan runs 14 days unless the librarian changes the date. The borrow date is not in the future.
6. A renewal adds 14 days to the due date, not to today. A loan can be renewed twice. An overdue loan cannot be renewed. A blocked reader's loans cannot be renewed either (a choice of this application).
7. A loan is overdue from the day after its due date. "Today" comes from one clock function (`src/domain/dates.ts`) that tests can set.
8. Returning a returned book changes nothing.
9. A reader has a name, an email and a card number (`LD-` and 4 to 6 digits). No two readers share an email, whatever its case, or a card. The next free card number is offered. The day of joining is set by the server.

Dates are calendar days (`YYYY-MM-DD` text). The arithmetic runs in UTC, so a time zone or a change to summer time cannot move a date; "today" is the local date of the person.

## Trying failures

**Demo tools** at the bottom of the sidebar (in the menu on a phone) make the server slow, fail to load or fail to save, empty the library (books and loans go, readers stay) and reset the demo data, the last two after a question. `?simulate=fail-read` (or `slow`, `fail-write`) starts in a mode. Data that cannot be read, or has another version number, is replaced by the demo data and the screen says so.

## Where things are

- `src/components/RecordDialog.vue` is the one dialog for adding and editing: loading, checking, saving once, unsaved values. `BookDialog` and `ReaderDialog` only bring their fields and rules.
- `src/use-server-errors.ts` is the one place that puts a refusal of the server at its field. The released form (2026.12.22) has no call for it, so it goes through `help` and `validate-status`. When a release has `setFieldErrors`, only this file and the `field(...)` bindings change.
- `src/keep-focus.ts` decides where the focus goes when a row has left its list.

## Layout on a phone

A table keeps one column: the record, with its figures and its actions under the name. No page scrolls sideways at 390 px.

## Known limits

- Readers cannot be deleted; an account that is no longer used is blocked.
- One librarian. Each request starts from what is stored, so two tabs do not overwrite each other, but a tab does not redraw when another one writes.
- When the browser refuses storage, the application works in memory and says that changes are not kept. The development server of vue-router reads `localStorage` itself, so a browser that throws on the property works with the built application only.
- The lists of books and readers on the lending desk show the first 10 matches; typing narrows them.
- English only. The browser tests run in Chromium only; screen readers, Safari and Firefox were not tried.
