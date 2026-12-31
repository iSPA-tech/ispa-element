# Patterns (Vue 3, React 19, Blade)

This folder compiles and tests the pattern files of the agent skill, `agent-skills/shared/patterns/`. It imports them from there, so what is tested is what `element-lookup pattern <id> --adapter <name>` prints. It installs the released packages (2026.12.26) from npm and Packagist, not the workspace.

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

`composer.lock` is ignored by the repository, so the Blade package is pinned in `composer.json`.

After a change of a pattern or of its `pattern.md`: `node agent-skills/shared/scripts/patterns.mjs --write`, `node agent-skills/build.mjs`, `pnpm skills:test`, and the tests here.
