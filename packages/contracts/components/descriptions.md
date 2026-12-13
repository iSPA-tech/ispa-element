---
id: descriptions
status: beta
summary: Read-only list of labels and values, laid out in a grid of columns.
anatomy: [root, table, row, label, content]
api:
  props:
    column: { type: number | object, default: { xxl: 3, xl: 3, lg: 3, md: 3, sm: 2, xs: 1 } }
    bordered: { type: boolean, default: false }
    size: { type: string, default: default, values: [default, middle, small] }
  slots: [default]
  events: []
states: []
keyboard: []
aria:
  role: table
  item_role: row
  attributes: [scope]
motion: []
footprint: { width: fluid, height: 'bordered cell padding 16px 24px (12px 24px middle, 8px 16px small); plain item gap 16px (12px, 8px); 14px text; 8px radius' }
strings: {}
depends_on: [descriptions-item]
gate: [light, dark, 375px, axe, no-console-errors]
replaces:
  antd: a-descriptions
  props: { column: column, bordered: bordered, size: size }
  unsupported: [title, extra, layout, colon, labelStyle, contentStyle]
---

# Descriptions

Put one `i-descriptions-item` in the slot for each pair.

```vue
<i-descriptions bordered size="small" :column="2">
  <i-descriptions-item label="Name">Linh</i-descriptions-item>
  <i-descriptions-item label="Notes" :span="2">...</i-descriptions-item>
</i-descriptions>
```

## Columns

`column` is a number, or an object that gives a number for each screen width: `{ xs: 1, sm: 2, md: 3 }`. The
widths are ant-design's: `xs` under 576px, `sm` from 576px, `md` 768px, `lg` 992px, `xl` 1200px and `xxl` 1600px.
The largest width that matches and has an entry wins; a width without an entry falls back to 3. Without `column`
the object in the default above is used, as in ant-design: three columns, two under 768px, one under 576px.

An item takes `span` columns (1 by default). An item that does not fit in the rest of the row starts a new row, and
the last item of a row is stretched to fill it.

## Markup

The list is a real `<table>`. In the bordered form each pair is a row header (`<th scope="row">`, the label) and a
cell (the value), so a screen reader reads label and value together. Without a border each pair is one cell with
the label, a colon and the value. When a bordered table is wider than its box it scrolls sideways inside itself.

## Size

`default`, `middle` and `small` are ant-design's own names.

## Not supported

`layout="vertical"`, the header (`title`, `extra`) and `colon` had no use in the admin. Put a heading above the list.
