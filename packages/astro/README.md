# @ispa-tech/element-astro

iSPA Element components for Astro 5 and later. They write plain HTML on the server, so a page has its content without a script. No framework, no Tailwind and no CSS reset is needed.

```bash
npm install @ispa-tech/element-astro
```

```astro
---
import { IButton, IModal, ISelect } from '@ispa-tech/element-astro'
---
<html lang="en" data-theme="light">
  <ISelect name="city" aria-label="City" showSearch options={[{ value: 'hue', label: 'Hue' }, { value: 'hanoi', label: 'Hanoi' }]} />
  <IButton commandfor="terms" command="show-modal">Terms</IButton>
  <IModal id="terms" title="Terms">Orders are sent on weekdays.</IModal>
</html>
```

There is nothing else to set up. Each component brings its own stylesheet, and Astro puts on a page only those of the components it shows. The script of `@ispa-tech/element-html` (48 kB gzip) comes to the pages that have a component which needs it, once. Astro bundles both.

`data-theme="light"` or `"dark"` on `<html>` sets the theme. The page itself can use the tokens: `background: var(--color-bg); color: var(--color-ink)`.

## Values and events

The components have no state in the browser: they are the markup of [`@ispa-tech/element-html`](../html/README.md) with props. That page lists the events and what a script can call.

- **Forms.** A native control holds each value. `name`, `required`, `min`, `aria-label` and the like go to that control, `class` and `style` to the element around it. Read the form with `new FormData(form)`, and listen to `input` and `change`.
- **Modal and drawer.** A button opens one with `commandfor="<id>"` and `command="show-modal"`; a script does it with `dialog.showModal()`. The OK button closes a modal with the `returnValue` `ok`. `closedby="none"` or `"closerequest"` says what may close it.
- **Alert, tag and badge.** The close button takes the element away and sends `ispa:dismiss`, which a script can prevent.
- **Table.** Sorting and the choice of rows happen in the browser. Pages are links: use `paginate()` of Astro with `IPagination` (see [`examples/astro`](../../examples/astro)).
- **A view transition or HTML that comes later** needs no call.

`IForm` checks its fields with the rules of the browser and writes the message under the field:

```astro
<IForm>
  <IFormItem for="mail" label="Email" required help="">
    <IInput id="mail" name="email" type="email" required data-value-missing="Enter your email" />
  </IFormItem>
  <IButton type="submit" variant="primary">Send</IButton>
</IForm>
```

## Content with markup

Many props have the same names as in `@ispa-tech/element-react`, but not all of them, and events differ. Before you move code from React, check the types of the component, or `registry/astro/<component>.json` in `@ispa-tech/element-contracts`. Where React takes a node, a component here takes a string, or a slot of the same name. The parts of a list take their markup from the slot with the `key` of the entry:

```astro
<ICard>
  <h2 slot="title">Orders</h2>
  Content
</ICard>
<ITabs items={[{ key: 'new', label: 'New' }, { key: 'all', label: 'All' }]}>
  <p slot="new">…</p>
  <p slot="all">…</p>
</ITabs>
```

`ITable` takes a function for its cells. When it returns nothing, the plain value stands in the cell:

```astro
<ITable rowKey="id" dataSource={orders} columns={[{ key: 'id', title: 'Order', dataIndex: 'id' }, { key: 'state', title: 'State' }]}>
  {(column, order) => column.key === 'state' && <ITag color="success">{order.state}</ITag>}
</ITable>
```

## Language

The texts that the components bring are English. A middleware changes them, with the keys of the Vue and React packages:

```ts
// src/middleware.ts
import { defineMiddleware } from 'astro:middleware'

export const onRequest = defineMiddleware(({ locals }, next) => {
  locals.ispaTexts = { 'ispa.modal.close': 'Đóng', 'ispa.datepicker.today': 'Hôm nay' }
  return next()
})
```

The parts that open in the browser, such as the calendar, read the same object from `data-ispa-texts` on `<html>`: `<html lang="vi" data-ispa-texts={JSON.stringify(Astro.locals.ispaTexts)}>`.

Numbers and dates follow `locale` of the component, else the i18n routing of Astro.

## What is different from the React package

- `IStatStrip` takes its tiles as `items`, and `ITimeline` with `progress` needs `progress` on each item too: an Astro component does not know what is around it.
- `ITable` has no pages or loading state of its own, and `IPagination` has links only.
- `ITable` has `selectable` in place of `rowSelection`, and reports sorting and the choice of rows with the events `ispa:sort` and `ispa:select`.
- `IFormItem` takes `for` in place of `htmlFor`, and has no `error` prop: give the message as `help`, with `status="error"`.
- `IModal` has `fullscreen`. It has no `open`, `maskClosable` or `keyboard` prop: a button or `showModal()` opens it, and the `closedby` attribute says what may close it.
- `IDescriptions` takes a number of columns, not one for each screen width.

## Development

`examples/` holds the pages of `apps/docs/src/html`, written with the components. The test renders each and compares it with the original, which the visual and accessibility checks of the plain HTML package cover. `node scripts/examples.mjs astro` at the root installs the packed packages in the site of `examples/astro`, builds it and opens every page.
