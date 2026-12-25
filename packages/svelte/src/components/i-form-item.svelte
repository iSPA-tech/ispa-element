<!--
  What it does: Label, control, message and hint of one field of a form.
  Docs: https://element.ispa.tech/components/form-item
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/form-item.css'
  import { bemClasses, formItemRecipe } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'

  interface Props extends HTMLAttributes<HTMLDivElement> {
    label?: string | Snippet
    /** The id of the control. The message is `<for>-help` and the hint is `<for>-extra`: name them in `aria-describedby` of the control. */
    for?: string
    /** For a group of radios or boxes: the id of the label, to name in `aria-labelledby` of the group. */
    labelId?: string
    /** Shows the star. The control has `required` of its own. */
    required?: boolean
    /** `vertical` or `horizontal`. */
    layout?: string
    /** `error`, `warning` or `success`. */
    status?: string
    /** The message under the field. An empty one keeps a place for the messages of `IForm`. */
    help?: string | Snippet
    /** A hint that stays. */
    extra?: string | Snippet
  }
  let { label, for: control, labelId, required = false, layout, status, help, extra, class: className, children, ...rest }: Props = $props()
  const id = $derived(control ?? labelId?.replace(/-label$/, ''))
  const look = $derived(bemClasses(formItemRecipe, { layout, tone: status, gap: help === undefined && extra === undefined }))
</script>

{#snippet part(content: string | Snippet)}{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}{/snippet}

<div {...rest} class={[look.root, className]}>
  {#if label}
    <!-- Without an id of its own the label keeps the one that the script of a field gives it: Svelte removes an attribute that it knows as `undefined`. -->
    <svelte:element this={control ? 'label' : 'div'} class={look.parts.label} for={control} {...labelId ? { id: labelId } : {}}>
      {#if required}<span class={look.parts.required} aria-hidden="true">*</span>{/if}{@render part(label)}
    </svelte:element>
  {/if}
  <div class={look.parts.body}>
    <div class={look.parts.control}><div class={look.parts.field}>{@render children?.()}</div></div>
    {#if help !== undefined}<div class={look.parts.help} id={id && `${id}-help`}>{@render part(help)}</div>{/if}
    {#if extra !== undefined}<div class={look.parts.extra} id={id && `${id}-extra`}>{@render part(extra)}</div>{/if}
  </div>
</div>
