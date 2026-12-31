# Library desk (Vue 3, iSPA Element)

> **This is a reference application written by an agent with full access to the library's documentation. It is not one of the applications of an independent benchmark, and it must not serve as an answer in a benchmark or be given to a measured agent as context.**

A lending desk for a small library: what needs doing today, lending, returns and renewals, books and readers. It uses the published packages only (`@ispa-tech/element-vue`, `@ispa-tech/element-core` and `@ispa-tech/element-tokens`, at the version in `package.json`). There is no backend. A fake server in the browser answers after a short delay and keeps the data in `localStorage`. The books are real works in the public domain with invented ISBNs; every reader, address and loan is invented.

## Run it

Node 22.12 or newer.

```sh
npm ci
npm run dev
npm run build                     # type check and production build
npm test                          # unit tests of the rules and the data
npx playwright install chromium   # once
npm run test:browser              # starts its own dev server on port 4471, or on `PORT`
```

## Deploy

The application is served at <https://element.ispa.tech/showcase/library/>, as a static copy inside the documentation site. The build is a folder of static files (`dist/`); any host with the fallback and the headers below serves it as well.

```sh
npm ci
npm run build -- --base=/showcase/library/     # leave --base out to serve from the root of a domain
npm run preview -- --base=/showcase/library/   # http://localhost:4173/showcase/library/
```

The value of `--base` starts and ends with `/`, and the preview needs the same value as the build.

- **Static files.** Put the content of `dist/` in the folder that the base path names. Nothing runs on the server.
- **Fallback.** A deep link such as `/showcase/library/readers/r6` is no file. The server answers it with `index.html` and status 200. nginx: `location /showcase/library/ { try_files $uri $uri/ /showcase/library/index.html; }`
- **Caching.** Files in `assets/` have a hash in their name: `Cache-Control: public, max-age=31536000, immutable`. `index.html`: `Cache-Control: no-cache`.
- **Headers.** `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Content-Security-Policy: default-src 'self'; connect-src 'none'; form-action 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'self'`.
- **Search engines.** The default is to stay out: `index.html` has `noindex, nofollow`; send `X-Robots-Tag: noindex, nofollow` as well. Remove both only when the owner wants it listed.
- **Storage.** The data is in `localStorage`, which all applications of one origin share, under the keys `library-desk` and `ispa.theme`.

## Screens

Seven screens, and a page for an unknown address.

| Address | What it is for |
|---|---|
| `/` | Figures that lead to their list, loans that are overdue or due today with Return and Renew, recent activity. |
| `/lend` | Choose a reader, choose a book, check the dates, confirm. The reader's books are beside the form. Someone without a card is added on the spot and chosen. `?reader=` and `?book=` preselect. |
| `/loans` | Search by reader, card, title or ISBN. Views: on loan, overdue, due today, returned. After a return the focus is on the next loan, or back in the search for the next scan. |
| `/books` | Search, category and availability filters, add, edit, delete. "1 on loan" leads to who has the copy. |
| `/books/:id` | Details, who has it now, past loans, lend, edit, delete. Titles lead here from every list. |
| `/readers`, `/readers/:id` | Search and status filter, add and edit; account, books on loan, history, block and unblock. |

Search, filters, view and page are kept in the address.

## Rules

They are plain functions in `src/domain/rules.ts`; the screens ask them and the fake server enforces them. `tests/` covers each one.

1. Copies on the shelf are the copies minus the open loans, never below zero.
2. A book with open loans cannot be deleted, and its copies cannot be set below the open loans.
3. A blocked reader cannot borrow. A blocked reader can still return books.
4. A reader has at most 5 open loans.
5. The due date is after the borrow date and not before today. Dates are written like 31 Dec 2026 everywhere; 31/12/2026 can be typed too (`DateField.vue`). A date that cannot be read, or lies outside the limits under the field, stops the loan. A loan runs 14 days unless the librarian changes the date. The borrow date is not in the future.
6. A renewal adds 14 days to the due date, not to today. A loan can be renewed twice. An overdue loan cannot be renewed. A blocked reader's loans cannot be renewed either (a choice of this application).
7. A loan is overdue from the day after its due date. "Today" comes from one clock function (`src/domain/dates.ts`) that tests can set.
8. Returning a returned book changes nothing.
9. A reader has a name, an email and a card number (`LD-` and 4 to 6 digits). No two readers share an email, whatever its case, or a card. The next free card number is offered. The day of joining is set by the server.

Dates are calendar days (`YYYY-MM-DD` text). The arithmetic runs in UTC, so a time zone or a change to summer time cannot move a date; "today" is the local date of the person.

## Trying failures

Every screen says at its foot that this is a demonstration; on a phone **Reset demo data** is beside that line. **Demo tools** at the bottom of the sidebar (in the menu on a phone) make the server slow, fail to load or fail to save, empty the library (books and loans go, readers stay) and reset the demo data, the last two after a question. `?simulate=fail-read` (or `slow`, `fail-write`) starts in a mode. Data that cannot be read, or has another version number, is replaced by the demo data and the screen says so.

## Where things are

- `src/components/RecordDialog.vue` is the one dialog for adding and editing: loading, checking, saving once, unsaved values. `BookDialog` and `ReaderDialog` only bring their fields and rules.
- `src/server-errors.ts` hands a refusal of the server to `setFieldErrors` of the form, which shows each message at its field, and returns what no field shows.
- `src/notify.ts` holds the one message after an action: the next one replaces it, and another screen clears it.
- `src/data/seed.ts` makes the demo data: a year of loans relative to today, the same for everyone on the same day, within the rules above.
- `src/keep-focus.ts` decides where the focus goes when a row has left its list.

## Layout on a phone

A table with `stack` shows each record as a block of labels and values, with its actions at the end. Deleting a book is on the page of the book. No page scrolls sideways at 390 px.

## Known limits

- Readers cannot be deleted; an account that is no longer used is blocked.
- One librarian. Each request starts from what is stored, so two tabs do not overwrite each other, but a tab does not redraw when another one writes.
- When the browser refuses storage, the application works in memory and says that changes are not kept. The development server of vue-router reads `localStorage` itself, so a browser that throws on the property works with the built application only.
- The lists of books and readers on the lending desk show the first 10 matches; typing narrows them.
- English only. The browser tests run in Chromium only; screen readers, Safari and Firefox were not tried.
