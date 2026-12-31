---
title: Buttons and components in a table cell
summary: Blade: @ispaCell draws a column with any Blade.
en: [table action, action column, component in a table cell, button in a table row, blade table cell, ispaCell, HtmlString in table]
vi: [nút trong bảng, cột thao tác, component trong ô bảng, hiển thị badge trong bảng]
group: Data management
---

## Dependencies

- Blade: `@ispaCell`, from 2026.12.25. Vue: the `bodyCell` slot. Other adapters: `lookup show table`.

## Behaviour

- Write it directly inside the tag of the table. It has `$record`, `$value`, `$index` and the variables of the page, and `{{ }}` escapes.

```blade
<x-ispa::table :columns="$columns" :data-source="$rows">
    @ispaCell('actions')
        <x-ispa::button href="{{ route('people.edit', $record['id']) }}">Edit {{ $record['name'] }}</x-ispa::button>
    @endIspaCell
</x-ispa::table>
```

- A key without a column draws nothing. The expanded row still takes a function.

## Accessibility

- Give each button the name of its record.

## Common mistakes

- `'cells' => ['actions' => fn () => '<x-ispa::button>Edit</x-ispa::button>']`: Blade tags inside a string are not compiled, and the closure's text is escaped. A closure returns text or `Htmlable`, such as `view(...)`.
- Wrapping `Blade::render` in `new HtmlString` for data a person typed: the data is then compiled as Blade.
