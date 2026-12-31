# Project Tasks (React 19, iSPA Element)

> **This is a reference application written by an agent with full access to the library's documentation. It is not one of the applications of an independent benchmark, and it must not serve as an answer in a benchmark or be given to a measured agent as context.**

Projects and tasks of a small team: what is late, who does what, a list and a board. It uses the published packages only (`@ispa-tech/element-react`, `-core`, `-css` and `-tokens`, at the version in `package.json`), React Router and Tailwind CSS. There is no backend. A fake server in the browser answers after a short delay and keeps the data in `localStorage`. Every person, project and task is invented, and some titles are in Vietnamese and Spanish.

## Run it

Node 22.12 or newer.

```sh
npm ci
npm run dev
npm run build                     # type check and production build
npm test                          # unit tests of the rules and the data
npx playwright install chromium   # once
npm run test:browser              # starts its own servers on ports 4491 and 4492, or on `PORT` and the next one
```

The browser tests have two parts. `npx playwright test --project=app` is what a person does and what can go wrong, on the development server. `npx playwright test --project=built` checks every screen with axe at 390 and 1440 pixels, on the built application under a sub path with the strict content policy below. `SHOTS=<folder>` in front of the second one also writes a picture of each screen; `ALL=1` does every screen in dark.

## Serve it

The build is a folder of static files (`dist/`).

```sh
npm run build -- --base=/showcase/tasks/     # leave --base out to serve from the root of a domain
npm run preview -- --base=/showcase/tasks/   # http://localhost:4173/showcase/tasks/
```

- **Base.** The value starts and ends with `/`, and the preview needs the same value as the build.
- **Fallback.** A deep link such as `/showcase/tasks/tasks/t4` is no file. The server answers it with `index.html` and status 200. nginx: `location /showcase/tasks/ { try_files $uri $uri/ /showcase/tasks/index.html; }`
- **Caching.** Files in `assets/` have a hash in their name: `Cache-Control: public, max-age=31536000, immutable`. `index.html`: `Cache-Control: no-cache`.
- **Content policy.** `default-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'self'`. It needs no `unsafe-inline`. `npm run preview` sends it.
- **Storage.** The data is in `localStorage`, which all applications of one origin share, under the keys `project-tasks` and `ispa.theme`.

## Screens

| Address | What it is for |
|---|---|
| `/` | Figures that lead to their list, what is late or due this week, active projects, open tasks per person, recent activity. |
| `/tasks` | Every task as a table or as a board (`?view=board`), with search, five filters, sorting and pages. "My tasks" is the same list with a filter. |
| `/tasks/:id` | One task: status, person, date, priority, description, history. |
| `/projects` | Projects with their progress, search, status filter, sorting. |
| `/projects/:id` | One project and its tasks, as a list or a board. |

Search, filters, sorting, view and page are in the address, so a reload, a link and Back keep them. A card on the board moves with the select on it, which works with a keyboard and a finger, or is dragged with a mouse. The message after a move takes it back.

## Rules

They are plain functions in `src/domain/rules.ts`; the screens ask them and the fake server enforces them.

1. A task is late from the day after its due date. A done task is never late. "This week" is today and the six days after it.
2. The day a task was done is set when it becomes done and goes when it is opened again.
3. A task belongs to one project and stays in it. Its reference is the key of the project and a number, such as WEB-4. A number is never used twice.
4. A key has 2 to 5 letters, no two projects share one, and it is fixed once a task has it.
5. A project is due on or after its start. A task may be due after its project; the form says so and allows it.
6. A project with open tasks cannot be completed. A completed project takes no new task, and none of its tasks is opened again until the project is.
7. Deleting a project deletes its tasks. Its key has to be typed first.
8. A record that was changed since it was opened, for example in another tab, is not overwritten.
9. In every sort order, tasks without a date or a person come last.

Dates are calendar days (`YYYY-MM-DD` text), and the arithmetic runs in UTC. "Today" comes from one clock function in `src/domain/dates.ts`. Dates are shown like 31 Dec 2026; 31/12/2026 can be typed too.

## Trying failures

**Demo tools** at the bottom of the sidebar (in the menu on a phone) make the server slow, fail to load or fail to save, start without any project, and reset the demo data. `?simulate=fail-read` (or `slow`, `fail-write`) starts in a mode. Stored data that cannot be read is replaced by the demo data, and the screen says so.

## Where things are

- `src/components/RecordDialog.tsx` is the one dialog for adding and editing: loading, checking, saving once, what the server refuses, unsaved values. `TaskDialog` and `ProjectDialog` only bring their fields.
- `src/components/TasksView.tsx` is the list and the board with the filters, on the page of all tasks and on the page of a project.
- `src/use-loader.ts` hears only the newest request. `src/use-list-query.ts` keeps the filters in the address. `src/use-unsaved.ts` guards typed values. `src/keep-focus.ts` decides where the focus goes when a task has moved away.
- `src/style.css` has imports only: Tailwind, the tokens and the styles of the components in use. There is no rule of its own.

## Ways around the library

What the application had to do itself with version 2026.12.26. Each place has a comment.

| Where | Why |
|---|---|
| `RecordDialog.tsx` | The React package has no form component. Values, checks and the focus on the first error are written here, and `IFormItem` shows the message. |
| `links.ts` | `IStatTile` and `IBreadcrumb` draw plain links, and the provider takes no router. One handler on the page hands their clicks to React Router; without it each click would load the whole application again. |
| `DateField.tsx` | `IDatePicker` reads only the format it shows. A date typed as 31/12/2026 is written out before the picker reads it. |
| `TaskTable.tsx`, `ProjectsPage.tsx` | `ITable` cannot hide columns by width, take a name, or put attributes on a row. The columns are chosen with a media query, the name is on the region around the table, and the mark for the focus is inside the cells. |
| `StatusSelect.tsx` | `ISelect` has no quiet look for a table. The frame is hidden with utilities on `[data-part=field]`. |
| `TasksView.tsx` | List and Board are links with `aria-current`, because they change the address. |
| `PageHeader.tsx`, `NotFoundPage.tsx` | There is no page header, and the title of `IResult` is always a level 2 heading. |
| `TaskBoard.tsx` | There is no board component. It is the HTML drag and drop of the browser, with the select as the equal way. |

## Known limits

- One accessibility finding is open. The month and the year in the head of the calendar are buttons that show "December" and "2026" but are named "Choose a month" and "Choose a year", so someone who controls the computer by voice cannot say what they see. It is in the library; the axe test leaves out exactly these two buttons.
- Dragging works with a mouse from 768 pixels up. There is no order of one's own inside a column: cards go by date and priority, and a column shows the first ten with a link to the rest.
- Taking back a move out of Done sets the day it was done to today.
- One person uses it, Mara Quillon. There is no sign-in and no comment on a task.
- English only. The browser tests run in Chromium only; Safari, Firefox and screen readers were not tried.
