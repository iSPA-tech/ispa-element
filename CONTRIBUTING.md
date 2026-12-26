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
- Add a changeset (`pnpm changeset`) for every user-visible change. The repository is in pre mode on the `next` tag.
- Commit messages follow Conventional Commits.
