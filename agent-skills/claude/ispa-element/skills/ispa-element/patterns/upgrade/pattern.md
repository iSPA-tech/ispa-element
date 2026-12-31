---
title: Move a project to another version of the library
summary: One tool sets every package to one exact number; you install and test.
en: [upgrade, upgrade version, from 2026 to 2027, update the library, version mismatch, caret range does not reach the new year]
vi: [nâng cấp, nâng cấp phiên bản, từ 2026 sang 2027, cập nhật thư viện, lệch phiên bản]
group: User interaction
---

## Dependencies

- `@ispa-tech/element-codemod` from 2026.12.26. The recipe [upgrade-version](../../recipes/upgrade-version.md) has the whole path.

## Behaviour

- `npx @ispa-tech/element-codemod upgrade --version <number> --dry-run` shows the changes and the release notes to act on. Without `--dry-run` it writes the `package.json` files and prints the install command, which you run. Then `verify`; `undo` takes it back.
- The number has no leading zeros in npm: `2027.1.1`, not `2027.01.01`.
- The year is the major version, so `^2026.12.25` never reaches 2027. The tool pins exact numbers.
- Peer ranges, Composer and pub are only reported: change those by hand after a test.

## Accessibility

- Nothing to add.

## Common mistakes

- Moving one package only: all of them carry one number.
- Changing the number without the lock file: `check` calls it stale.
