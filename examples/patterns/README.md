# Patterns (Vue 3, React 19, Blade)

This folder compiles and tests the pattern files of the agent skill, `agent-skills/shared/patterns/`. It imports them from there, so what is tested is what `element-lookup pattern <id> --adapter <name>` prints. It installs the released packages (2026.12.28) from npm and Packagist, not the workspace.

```sh
npm install
composer install          # for the Blade pages; PHP 8.3 with ext-intl
npx playwright install chromium   # once
npm run typecheck         # strict, Vue and React
npm run build
npm test                  # behaviour and axe checks in Chromium
DARK=1 npm test           # the same checks in the dark theme
SHOTS=/some/folder npx playwright test shots   # contact sheets at 390 and 1280 px, light and dark
```

`src/demos.ts` gives each pattern its props from the in-memory backend in `src/fake.ts`. `npm run dev`, then `vue.html?pattern=login` or `react.html?pattern=login`; the Blade pages are written by `php blade/render.php` to `public-blade/`.

## The built site

`npm run build -- --base=/showcase/patterns/` writes a static site that runs under that sub path with
`default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:`. It needs `composer install`, because it
renders the Blade pages first. `npm run test:static` builds it and opens every preview under that policy.

`dist/patterns.json` lists the patterns for a gallery: `version`, `groups`, `source` (the folder that `files` are relative to) and
`patterns`, each with `id`, `title`, `summary`, `group`, `textOnly` and `adapters.<vue|react|blade>` = `{ live, preview, files }`.
`preview` is relative to the base of the build; `?dark` (Vue and React: `&dark`) shows it in the dark theme. `live: false` marks a
preview without behaviour: `build/static-blade.json` names the Blade pages whose expressions the Alpine build for this policy cannot
read. The group of a pattern is the `group:` line of its `pattern.md`.

`composer.lock` is ignored by the repository, so the Blade package is pinned in `composer.json`.

After a change of a pattern or of its `pattern.md`: `node agent-skills/shared/scripts/patterns.mjs --write`, `node agent-skills/build.mjs`, `pnpm skills:test`, and the tests here.
