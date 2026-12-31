# Contributing

ispa-element v2 is a pnpm monorepo (`packages/*`, `apps/*`). Node 24 and pnpm 10 are required.

```sh
pnpm install
pnpm lint    # type check per package
pnpm test    # Vitest projects
pnpm build   # every package
pnpm gate    # browser checks of the Vue adapter (Playwright); the others are the `gate:*` scripts
```

The native packages have their own commands. After a change of `packages/tokens/tokens.css`, or of a function of `packages/core` that the
Flutter package has too, run the first one and commit what it writes.

```sh
node scripts/native.mjs                              # tokens and test fixtures of both packages
pnpm --filter @ispa-tech/element-react-native test   # Jest
cd packages/flutter && flutter analyze && flutter test
```

## Reports and pull requests

A bug report needs the adapter, the version number, the browser and the smallest code that shows the fault; the issue form asks for them. A feature request says which screen needs it and what is used today.

Open a pull request against `v2`, not `main`. For a defect, add the test that fails without the fix. Run the tests of the packages you changed, such as `pnpm vitest run packages/vue/test/plugin.test.ts`; the Blade tests run with `composer install && vendor/bin/phpunit` in `packages/blade`.

## Rules

- Styling of the web packages uses Tailwind 4 utilities with design values in `@theme`. Custom CSS is allowed only for `@keyframes`, the reduced-motion clamp and dark selectors, each with a comment that gives the reason.
- Do not copy Tailwind Plus files into the repository. Ported MIT code keeps its upstream license line.
- Docs, contracts and code comments are written in English.
- Add a changeset (`pnpm changeset`) for every user-visible change. Changesets only collects the texts; the number is CalVer (below).
- Commit messages follow Conventional Commits.

## Release

Merging a pull request into `v2` checks the merged commit (`integrate.yml`), then updates the examples site and the `main` branch of the Blade
mirror. It publishes no package. A release is a decision of the maintainer:

1. On a branch from `v2`: `node scripts/release-calver.mjs YYYY.M.N`. It refuses a number that npm or pub.dev already has. Commit the result as
   `Version Packages (YYYY.M.N)`, open a pull request into `v2`, merge it, and merge nothing else until npm has all
   packages.
2. Wait until `verify` of the "Integrate" run of the merged commit is green.
3. Start the release with the SHA of that commit. Copy it from the merged pull request, so that the command confirms what you reviewed:

   ```sh
   gh workflow run release.yml --ref v2 -f version=YYYY.M.N -f sha=<the 40 characters> -f mode=publish
   ```

4. When npm has all packages: push the tag `vYYYY.M.N` on the same commit (this releases the Blade package), `flutter pub publish` in
   `packages/flutter`, and bring `v2` into `main`.
5. Make the GitHub Release for the tag and attach the Shopify folder, which the documentation tells people to download. It is not on npm:

   ```sh
   pnpm build && (cd packages/shopify/dist && zip -qrX element-shopify-YYYY.M.N.zip element)
   gh release create vYYYY.M.N --verify-tag --notes-file <notes> packages/shopify/dist/element-shopify-YYYY.M.N.zip
   ```

If the publish stops halfway, correct the cause and start the workflow again with the same number, the same SHA and `mode=resume`. It publishes
only what is missing. Never raise the number instead. If `v2` has moved on, put a branch `release/YYYY.M.N` on the SHA and use it as `--ref`.

If npm has nothing of the number yet, start again with `mode=publish`. A later commit of `v2` that passed the checks may take the number then,
also when it brought a new changeset: that change goes out too, and the changelog names it with the next number.

Do not use "Re-run" on a Release run from before December 28, 2026: it would run the old workflow. A tag on a commit without the present
`split-blade.yml` reaches the Blade mirror without a check.

### When a release cannot be completed

If some packages are out and the release files of that commit are the cause, `resume` meets the same fault, and a corrected commit is
refused because it is another one. There is no exception for this; the maintainer chooses:

- publish the missing packages by hand, from the packed files of the run (artifact `release-packages`). They then have no provenance, so the
  check of the tag refuses, and the Blade mirror is tagged by hand (commands at the top of `split-blade.yml`); or
- deprecate the published part on npm (`npm deprecate`), and release the corrected commit under the next number.

`pnpm release:rehearse` runs all of this, and the ways it can fail, against a local registry.
