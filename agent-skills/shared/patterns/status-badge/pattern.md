---
title: Status badge
summary: One map from a domain status to a word and a colour.
en: [status badge, status tag, colored label for status, status colour]
vi: [nhãn trạng thái, thẻ trạng thái, màu theo trạng thái]
vue: [tag]
react: [tag]
blade: [tag]
group: Data management
---

## Dependencies

- None. Make one badge per domain (orders, users), not one for all.

## Behaviour

- An unknown status is shown as itself in a neutral colour.

## Accessibility

- The word carries the meaning; colour only repeats it.

## Common mistakes

- A map written again in each page, so one status has two colours.
- A badge with a colour and no word.
