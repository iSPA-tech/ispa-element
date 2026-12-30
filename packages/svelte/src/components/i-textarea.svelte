<!--
  What it does: Multi-line text field that can grow with its text and show a character count.
  Docs: https://element.ispa.tech/components/textarea
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/textarea.css'
  import { bemClasses, textareaRecipe } from '@ispa-tech/element-core'
  import type { HTMLTextareaAttributes } from 'svelte/elements'
  import { behave, restored } from '../behaviour.svelte.ts'

  /** `class` and `style` go to the root; every other attribute goes to the textarea. */
  interface Props extends Omit<HTMLTextareaAttributes, 'value'> {
    value?: string | null
    /** Grow with the text: `true`, or bounds in rows. */
    autoSize?: boolean | { minRows?: number; maxRows?: number }
    showCount?: boolean
    /** `error` or `warning`. */
    status?: string
  }
  let { value = $bindable(), autoSize, showCount, status, rows = 2, class: className, style, ...rest }: Props = $props()
  const bounds = $derived(typeof autoSize === 'object' ? autoSize : {})
  const look = $derived(bemClasses(textareaRecipe, { tone: status === 'error' || rest.disabled ? 'default' : status, height: autoSize ? 'grow' : 'drag' }))
  // A line is 22px and the padding 10px.
  const height = (count: number) => `${count * 22 + 10}px`
  const limits = $derived([bounds.minRows && `min-height: ${height(bounds.minRows)}`, bounds.maxRows && `max-height: ${height(bounds.maxRows)}`].filter(Boolean).join('; '))
  const length = $derived([...new Intl.Segmenter().segment(value ?? '')].length)
  behave()
  let area = $state<HTMLTextAreaElement>()
  restored(() => area, () => area!.value !== (value ?? '') && (value = area!.value))
</script>

<span class={[look.root, className]} {style}>
  <span class={look.parts.field}>
    <textarea aria-invalid={status === 'error' ? 'true' : undefined} {...rest} class={look.parts.input} rows={autoSize ? (bounds.minRows ?? 1) : rows} style={limits || undefined} bind:value bind:this={area}></textarea>
  </span>
  {#if showCount}<span class={look.parts.count}>{rest.maxlength ? `${length} / ${rest.maxlength}` : length}</span>{/if}
</span>
