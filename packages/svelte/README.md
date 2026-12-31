# @ispa-tech/element-svelte

iSPA Element components for Svelte 5.57 and later, with or without SvelteKit. They render on the server, so a page has its content before the script runs. No Tailwind and no CSS reset is needed.

```bash
npm install @ispa-tech/element-svelte
```

```svelte
<script lang="ts">
  import { IButton, IModal, ISelect } from '@ispa-tech/element-svelte'

  let city = $state<string>()
  let open = $state(false)
</script>

<ISelect bind:value={city} aria-label="City" showSearch options={[{ value: 'hue', label: 'Hue' }, { value: 'hanoi', label: 'Hanoi' }]} />
<IButton onclick={() => (open = true)}>Order</IButton>
<IModal bind:open title="Place this order?" onok={() => save(city)}>It goes to {city}.</IModal>
```

There is nothing else to set up. Each component brings its own stylesheet, and Vite puts on a page only those of the components it shows. The script of `@ispa-tech/element-html` (48 kB gzip) loads after the page is there, and only when the page has a component which needs it.

`data-theme="light"` or `"dark"` on `<html>` sets the theme. The page itself can use the tokens: `background: var(--color-bg); color: var(--color-ink)`.

## Values and events

- **Bindings.** Everything that a person can change can be bound: `value` of a field, `checked`, `open`, `active` of the tabs, `current` and `pageSize` of the pages, `selected` and `sort` of a table, `pressed` of a toggle button. Without a binding the component keeps the value itself.
- **Events** are functions with the names of Svelte: `onchange`, `onselect`, `onok`, `ondismiss`. A text field, a checkbox and a button keep the events of the browser.
- **Attributes.** `name`, `required`, `min`, `aria-label` and the like go to the native control of a field, `class` and `style` to the element around it. The other components put every attribute on their first element.
- **Modal and drawer** also open with a button that has `commandfor="<id>"` and `command="show-modal"`. A handler of `onok` that returns `false`, or a promise that gives `false`, keeps the modal open; the button is busy until the promise is done. Until then, and while `confirmLoading` is on, Cancel, the button in the corner, Escape and the dark area do not close the dialog; `open = false` of the page does.
- **Forms.** Every field sends its value by `name`, so a form action of SvelteKit reads it from `request.formData()`.

A reset by the browser (`<button type="reset">`) empties the fields that a page binds, because Svelte writes no first values into the HTML it takes over. Put your own back in `onreset`: `<IForm onreset={() => setTimeout(() => (draft = { ...saved }))}>`.

After Back the browser puts the old texts into the fields and sends no event; the bindings take them over.

`IForm` checks its fields with the rules of the browser and writes the message under the field:

```svelte
<IForm method="post">
  <IFormItem for="mail" label="Email" required help="">
    <IInput id="mail" name="email" type="email" required data-value-missing="Enter your email" />
  </IFormItem>
  <IButton type="submit" variant="primary">Send</IButton>
</IForm>
```

## Content with markup

Many props have the same names as in `@ispa-tech/element-react`, but not all of them, and events differ. Before you move code from React, check the types of the component, or `registry/svelte/<component>.json` in `@ispa-tech/element-contracts`. Where React takes a node, a component here takes a string or a snippet, and the main content is `children`. The cells of a table come from one snippet, which writes the plain value of the columns it does not change:

```svelte
{#snippet cell(order, column, value)}
  {#if column.dataIndex === 'paid'}<ITag color={order.paid ? 'success' : 'warning'}>{order.paid ? 'Paid' : 'Open'}</ITag>
  {:else}{value}{/if}
{/snippet}

<ITable rowKey="id" dataSource={orders} pageSize={20} {cell} columns={[{ title: 'Order', dataIndex: 'id' }, { title: 'State', dataIndex: 'paid' }]} />
```

## Language

The texts that the components bring are English. The layout of a site changes them, with the keys of the Vue and React packages:

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import { setTexts } from '@ispa-tech/element-svelte'

  let { children } = $props()
  setTexts({ 'ispa.modal.close': 'Đóng', 'ispa.datepicker.today': 'Hôm nay' })
</script>

{@render children()}
```

The parts that open in the browser, such as the calendar, read the same object as JSON from `data-ispa-texts` on `<html>`. Numbers and dates follow the `locale` prop, else `lang` of the page. The server does not know that language: give `locale` to a number in another one.

## What is different from the React package

- `ITable` has `selectable`, `selected` and `onselect` in place of `rowSelection`. It also has `current`, `pageSize` and `sort`, which can be bound.
- `IFormItem` takes `for` in place of `htmlFor`, and has no `error` prop: give the message as `help`, with `status="error"`.
- `IModal` has `fullscreen` and `confirmLoading`, and has no `maskClosable` or `keyboard`: the `closedby` attribute of the dialog says what may close it.
- `IStatStrip` takes its tiles as `items`: on the server a component cannot count its children.
- `rootId` is the id of the element around a date or time picker; `id` goes to its input.

## Development

`apps/docs/src/svelte` holds the pages of `apps/docs/src/html`, written with the components. The test renders each on the server and compares it with the original. `pnpm gate:svelte` at the root checks them in a browser. `node scripts/examples.mjs sveltekit` installs the packed packages in the application of `examples/sveltekit`, builds it and opens every page.
