<script lang="ts">
  import { IActionBar, IDatePicker, IModal, IPopover, ISelect, ITimePicker } from '@ispa-tech/element-svelte'
  import { expose } from './dialog-stack.ts'

  const open = $state({ a: false, b: false, c: false })
  const gone = $state({ a: false, b: false, c: false })
  let bar = $state(false)
  expose({
    show: (...names) => names.forEach((name) => (open[name] = true)),
    shut: (...names) => names.forEach((name) => (open[name] = false)),
    drop: (name) => (gone[name] = true),
    bar: (on) => (bar = on),
  })
</script>

<section aria-label="Area"><button type="button" onclick={() => (open.a = true)}>Open A</button></section>
{#if !gone.a}<IModal bind:open={open.a} title="Dialog A"><input aria-label="Name" /> <button type="button" onclick={() => (open.b = true)}>Open B</button></IModal>{/if}
{#if !gone.b}
  <IModal bind:open={open.b} title="Dialog B">
    <input aria-label="Name" /> <button type="button" onclick={() => (open.c = true)}>Open C</button>
    <IPopover id="panel" trigger="click"><button type="button" popovertarget="panel">Panel</button>{#snippet content()}<button type="button">In the panel</button>{/snippet}</IPopover>
    <ISelect aria-label="Colour" options={[{ value: '', label: '' }, { value: 'red', label: 'Red' }, { value: 'blue', label: 'Blue' }]} />
    <IDatePicker aria-label="Day" />
    <ITimePicker aria-label="Hour" />
  </IModal>
{/if}
{#if !gone.c}<IModal bind:open={open.c} title="Dialog C"><input aria-label="Name" /></IModal>{/if}
<IActionBar open={bar}>
  {#snippet actions()}<button type="button" onclick={() => (bar = false)}>Discard</button>{/snippet}
</IActionBar>
