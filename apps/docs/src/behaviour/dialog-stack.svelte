<script lang="ts">
  import { IActionBar, IModal } from '@ispa-tech/element-svelte'
  import { expose } from './dialog-stack.ts'

  const open = $state({ a: false, b: false, c: false })
  let bar = $state(false)
  expose({
    show: (...names) => names.forEach((name) => (open[name] = true)),
    shut: (...names) => names.forEach((name) => (open[name] = false)),
    bar: (on) => (bar = on),
  })
</script>

<section aria-label="Area"><button type="button" onclick={() => (open.a = true)}>Open A</button></section>
<IModal bind:open={open.a} title="Dialog A"><input aria-label="Name" /> <button type="button" onclick={() => (open.b = true)}>Open B</button></IModal>
<IModal bind:open={open.b} title="Dialog B"><input aria-label="Name" /> <button type="button" onclick={() => (open.c = true)}>Open C</button></IModal>
<IModal bind:open={open.c} title="Dialog C"><input aria-label="Name" /></IModal>
<IActionBar open={bar}>
  {#snippet actions()}<button type="button" onclick={() => (bar = false)}>Discard</button>{/snippet}
</IActionBar>
