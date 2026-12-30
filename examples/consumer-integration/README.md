# Consumer integration suite (Vue 3, iSPA Element)

A small app that uses iSPA Element as a project outside this repository does: it installs the packages, builds for production and is tested in Chromium. The same tests run on the npm release, on a checkout, or on a folder of tarballs, so a change can be tried as a consumer gets it before it is released.

The app uses only what the packages export. All data is invented and there is no backend: `src/fake-api.ts` answers the requests, records them, and lets a test make one slow or fail.

## Run it

Node 24 and pnpm (for `checkout`). Port 5311 has to be free.

```sh
npm ci
npx playwright install chromium   # once

npm run packages -- npm 2026.12.18                  # the packages of a release
npm run packages -- checkout ../..                  # builds and packs a checkout of this repository (its dependencies must be installed)
npm run packages -- folder .packages/element-v2     # tarballs that are already there

npm run test:browser
```

`npm run packages` replaces the installed `@ispa-tech` packages and leaves `package.json` and `package-lock.json` alone. A checkout has the same version number as the last release, so the script compares every installed file with the tarball and stops when they differ. The tarballs of a checkout go to `.packages/<folder name>`, which git ignores; a third argument names another folder. `npm ci` brings back the release in the lock file.

## What is in it

`npm run dev` and `?case=<name>` open a page by hand.

| Page | What it has | Spec |
| --- | --- | --- |
| `coupon` | Number, select with number values, date range, each only `required` | `edit-forms` |
| `plan` | Price that may be 0, limit, switch that may be off, date kept as a dayjs object | `edit-forms` |
| `course` | Two counts, select with the value 0, list of numbers | `edit-forms` |
| `list` | Filters, pages, late answers, rows chosen over pages, deleting after a question | `list` |
| `nested` | A dialog over a dialog, each with a form | `nested` |
| `async-rule` | A rule that asks the server | `async-rule` |
| `server-errors` | A dialog whose save the server refuses, with messages for fields and rows | `server-errors` |

`edit-forms` fails as a whole on the releases 2026.12.11 to 2026.12.18: a rule that only says `required` refused every value that is not a string there. Its last case fails for a second reason on the releases up to 2026.12.18: the range picker swapped a new start with the old end.

`server-errors` fails on the releases up to 2026.12.22, whose form has no `setFieldErrors`. It needs the packages of a checkout, or the release after it.

No other case is known to fail on the packages of today. A case that does goes to its own spec, is not skipped, and moves to one of these specs when it is green.
