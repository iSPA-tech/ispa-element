<!--
  What it does: A form that the browser checks, with the message under each field.
  Docs: https://element.ispa.tech/components/form-item
-->
<script lang="ts">
  import '../base.ts'
  import type { HTMLFormAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'

  /** Every attribute goes to the form. */
  let { children, ...rest }: HTMLFormAttributes = $props()
  behave()
</script>

<ispa-form>
  <form {...rest}>
    {@render children?.()}
  </form>
</ispa-form>
