# Contributing

ispa-element v2 is a pnpm monorepo (`packages/*`, `apps/*`). Node 24 and pnpm 10 are required.

```sh
pnpm install
pnpm lint    # type check per package
pnpm test    # Vitest projects
pnpm build   # every package
pnpm gate    # quality gate (Playwright, from Task 6)
```

The native packages have their own commands. After a change of `packages/tokens/tokens.css`, or of a function of `packages/core` that the
Flutter package has too, run the first one and commit what it writes.

```sh
node scripts/native.mjs                              # tokens and test fixtures of both packages
pnpm --filter @ispa-tech/element-react-native test   # Jest
cd packages/flutter && flutter analyze && flutter test
```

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
   `Version Packages (YYYY.M.N)`, open a pull request into `v2`, merge it, and merge nothing else until step 3 is done.
2. Wait until `verify` of the "Integrate" run of the merged commit is green.
3. Start the release with the SHA of that commit, which is the head of `v2`:

   ```sh
   git fetch origin
   gh workflow run release.yml --ref v2 -f version=YYYY.M.N -f sha=$(git rev-parse origin/v2) -f mode=publish
   ```

4. When npm has all packages: push the tag `vYYYY.M.N` on the same commit (this releases the Blade package), `flutter pub publish` in
   `packages/flutter`, and bring `v2` into `main`.

If the publish stops halfway, correct the cause and start the workflow again with the same number, the same SHA and `mode=resume`. It publishes
only what is missing. Never raise the number instead. If `v2` has moved on, put a branch `release/YYYY.M.N` on the SHA and use it as `--ref`.

`pnpm release:rehearse` runs all of this, and the ways it can fail, against a local registry.
