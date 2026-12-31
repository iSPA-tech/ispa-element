# Playground (Vue 3, React 19, Blade)

The previews of the playground on the documentation site, <https://element.ispa.tech/en/playground>. The site has the controls and the code; this application has what it frames: one page for each framework, made from the released packages (2026.12.27) of npm and Packagist, not from the workspace.

```sh
npm install
composer install                  # PHP 8.3 with ext-intl
npx playwright install chromium   # once
npm run build                     # to dist, for the address /showcase/playground/
npm test                          # needs a build
```

Then, in `ispa-element-docs`: `npm run sync:playground -- --from=<this folder>`.

## How it works

- `src/definitions.ts` is the only place to change. It has one definition for each component: the controls, their values, how each framework spells them, what a framework does not have, and the code. The site takes a copy.
- **The preview and the code are one source.** The live previews of Vue and React are the code with `p` in the places of the props (`previewSource`). The Blade examples are rendered by PHP from the code of every combination (`scripts/render.php`), and the page looks one up.
- **Nothing is evaluated from the address.** `read()` takes only the names and values of a definition. The pages run under a content security policy without `unsafe-eval` and `unsafe-inline` scripts. Alpine makes functions of its expressions with `new Function`, so `scripts/generate.ts` writes the expressions of the Blade examples as functions beforehand.

## Tests

- `tests/registry.test.ts`: each control, name, value, default and note is in the component registry.
- `tests/code.test.ts`: the code for every value of every control passes `vue-tsc`, unknown props included.
- `tests/e2e/pairs.spec.ts`: that code and the preview draw the same.
- `tests/e2e/previews.spec.ts`: the built pages take every value without an error in the console, and pass axe in light and dark.

## Add a component

Add a definition, run `npm run build` and `npm test`. Take the code from the tested example of the registry, and keep each `note` in the words of the registry.
