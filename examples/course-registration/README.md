# Course registration (Laravel, Blade, iSPA Element)

> **A technical demonstration, not a product.** It has no login and no permissions, it is not deployed anywhere, and nobody maintains it for real data. It was written by an agent with access to the source of the library, so it must not serve as an answer in a benchmark or be given to a measured agent as context. The centre, the courses, the people, the telephone numbers and the addresses are invented.

The desk of a small training centre. The secretary has a parent on the telephone, or a line of people in front of her on the first evening:

- *Is there a seat in the ceramics course on Tuesday?* Type `ceramics tuesday`.
- *Put Lan on it.* Search by name, parent or telephone, with or without accents. Without a free seat Lan goes on the waiting list.
- *Who is waiting?* The list in its order, with the number to call and a note such as "no answer, 6 pm".
- *Sofía cancels, who moves up?* The page names the next in line, and one button gives the seat.
- *The list for the teacher.* One page to print, with a box for each date, or to show on a phone.

![The page of a course with a free seat and two people waiting](docs/desktop.png)

<img src="docs/mobile.png" width="260" alt="The page of today on a phone">

Laravel 13, Blade, Alpine, SQLite and Tailwind CSS 4, with iSPA Element 2026.12.26 from Packagist and npm. No Livewire, no Vue, no React.

## Run it

PHP 8.3 or newer with `intl` and `pdo_sqlite`, Composer, Node 22.12 or newer.

```bash
composer install
composer setup          # .env, database, example data, assets; keeps what is there
php artisan serve       # http://127.0.0.1:8000
```

The dates of the example data are counted from the day on which it was made. **After a few days, or to start again, reset it.** This deletes everything you entered:

```bash
composer reset-database
```

`APP_TIMEZONE` in `.env` decides when "today" begins.

## Tests

```bash
composer test                       # rules, pages, requests at the same time
npx playwright install chromium     # once
npm run test:e2e                    # the tasks of the desk, keyboard, phone, axe in both themes at 390, 1024 and 1440 px
npm run screenshots                 # the pictures above
```

The browser tests start their own server on port 4481 (`PORT` changes it) with their own database, `database/e2e.sqlite`.

## The rules, and where they are

`app/Registration.php` is the only place that writes enrolments. Each method is one transaction, and a refusal comes back as a message at the field.

| Rule | |
| --- | --- |
| Nobody is on a course twice | also a unique index in the database |
| Never more people than seats | also when two requests come at the same time, see below |
| The number of seats cannot go below the people who have one | |
| Only an open course takes enrolments | on a closed one, seats can still be cancelled and passed on to people who wait already |
| After a cancellation a student can enrol again | at the end of the line |
| A finished course is read-only | the application asks before a course is finished, because there is no way back |
| The last date is not before the first, the end is after the start | `app/Http/Requests/CourseRequest.php` |

A free seat does not go to the next in line by itself: the secretary calls first.

**Two requests at the same time.** The first statement of each transaction writes the row of the course, so the second request waits and then reads the new numbers. `tests/Feature/RaceTest.php` sends six requests for the last seat from six processes: one gets it, five are refused with a message. This proves it for SQLite, which lets one writer at a time into the whole database. SQLite has no lock on a single row, so it cannot prove that the same statement is enough on MySQL or PostgreSQL. It should be, but it was not run there.

## Where things are

| | |
| --- | --- |
| `routes/web.php`, `app/Http/Controllers` | The pages and the actions |
| `app/Support/Searchable.php` | Finds "Nguyễn" for `nguyen`: a plain copy of the texts in each row |
| `app/Support/Term.php` | The term (Spring, Summer, Autumn) follows from the first date |
| `resources/views/components/layout.blade.php` | The shell, the message after a save, the focus after a page load |
| `resources/views/courses/show.blade.php` | The page where most of the work is done |
| `resources/views/courses/enrol.blade.php`, `resources/views/enrolments/results.blade.php` | The enrol dialog. The server answers the search with a piece of Blade |
| `resources/js/app.js` | The student search and the line under the dates of a course; all other behaviour is from the library |
| `resources/css/app.css` | The colours and the font |
| `config/centre.php` | Rooms, languages, people at the desk |
| `database/seeders/DatabaseSeeder.php` | The example data |

## What to look at for iSPA Element

- **Many forms on one page:** each row of the waiting list has a form for its note. `form-key` keeps the message and the typed text of a refused one apart from the others, and `send-once` stops a double press.
- **A dialog with a form:** `ok-form`, `opener` and `Support::refused()` bring it back open, with the message at the field, and put the focus back when it closes.
- **A list from Eloquent:** the paginator goes into `<x-ispa::table>` as it is, and `@ispaCell` draws links and seats in a cell.
- **Questions:** `$ispaConfirm` with its own words on the buttons, `x-ispa-confirm` for a short one.
- **A look of its own:** two colour ladders in `app.css`, and all components follow in both themes.

## Limits

- The name at the desk is chosen, not proved. The history is a help for the memory, not evidence.
- Courses and students cannot be deleted. Two courses in the same room at the same time are not noticed.
- A course meets once a week, without holidays. The list for the teacher has room for ten dates.
- Enrolling needs JavaScript, because it happens in a dialog. The other forms post without it, and then cancelling asks nothing.
- Tried in Chromium only.

## Licences

The font is [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro) under the SIL Open Font License 1.1, installed from npm (`@fontsource/be-vietnam-pro`). There are no other pictures or texts of others.
