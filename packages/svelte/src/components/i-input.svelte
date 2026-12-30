<!--
  What it does: Text field with a clear button, a count, a show button for a password, a search button and addons.
  Docs: https://element.ispa.tech/components/input
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/input.css'
  import { bemClasses, CLOSE_ICON, inputRecipe, isImeKey } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { behave, restored } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  /** `class` and `style` go to the root; every other attribute goes to the input. */
  interface Props extends Omit<HTMLInputAttributes, 'size' | 'prefix' | 'value'> {
    value?: string | number | null
    /** `xs`, `sm`, `base`, `md` or `lg`. */
    size?: string
    /** `error` or `warning`. */
    status?: string
    /** Inside the field, before and after the text. */
    prefix?: string | Snippet
    suffix?: string | Snippet
    /** Attached outside the field. */
    addonBefore?: string | Snippet
    addonAfter?: string | Snippet
    /** A button that empties the field. */
    allowClear?: boolean
    showCount?: boolean
    /** With `type="password"`: false leaves the show and hide button out. */
    visibilityToggle?: boolean
    /** Its own width: false leaves it to the page. */
    full?: boolean
    /** Enter, or the search button of `type="search"`. */
    onsearch?: (value: string) => void
    /** The native input. */
    input?: HTMLInputElement
  }
  let {
    type = 'text', value = $bindable(), size, status, prefix, suffix, addonBefore, addonAfter, allowClear, showCount, visibilityToggle = true, full, placeholder,
    onsearch, onkeydown, input = $bindable(), class: className, style, ...rest
  }: Props = $props()
  const text = getTexts()
  const search = $derived(type === 'search')
  const look = $derived(
    bemClasses(inputRecipe, {
      size, tone: status === 'error' ? 'default' : status, full: full ?? !(className || style), 'joined-start': Boolean(addonBefore), 'joined-end': Boolean(addonAfter) || search,
    }),
  )
  const parts = $derived(look.parts)
  const length = $derived([...new Intl.Segmenter().segment(String(value ?? ''))].length)
  const find = () => onsearch?.(String(value ?? ''))
  behave()
  restored(() => input, () => input!.value !== String(value ?? '') && (value = input!.value))
</script>

{#snippet part(content: string | Snippet)}{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}{/snippet}

<span class={[look.root, className]} {style}>
  {#if addonBefore}<span class={parts['addon-before']}>{@render part(addonBefore)}</span>{/if}
  <span class={parts.field}>
    {#if prefix}<span class={parts.prefix}>{@render part(prefix)}</span>{/if}
    <!-- A search field is a text field with a button: the native type adds a clear button of its own. The clear button needs a placeholder. -->
    <input
      type={search ? 'text' : type}
      placeholder={placeholder ?? (allowClear ? ' ' : undefined)}
      aria-invalid={status === 'error' ? 'true' : undefined}
      {...rest}
      class={parts.input}
      bind:value
      bind:this={input}
      onkeydown={(event) => {
        onkeydown?.(event)
        if (event.key === 'Enter' && !isImeKey(event)) find()
      }}
    />
    {#if allowClear}
      <button type="button" tabindex="-1" class={parts.clear} aria-label={text('ispa.input.clear', 'Clear')}>
        <svg class={parts['clear-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d={CLOSE_ICON} /></svg>
      </button>
    {/if}
    {#if type === 'password' && visibilityToggle}
      <button type="button" class={parts.visibility} aria-label={text('ispa.input.show_password', 'Show password')} aria-pressed="false">
        <svg class={parts['visibility-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" /><circle cx="10" cy="10" r="2.25" /><path d="M3.5 3.5l13 13" /></svg>
      </button>
    {/if}
    {#if showCount}<span class={parts.count}>{rest.maxlength ? `${length} / ${rest.maxlength}` : length}</span>{/if}
    {#if suffix}<span class={parts.suffix}>{@render part(suffix)}</span>{/if}
  </span>
  {#if search}
    <button type="button" tabindex="-1" class={parts.search} aria-label={text('ispa.input.search', 'Search')} onclick={find}>
      <svg class={parts['search-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="5.25" /><path d="M13 13l4 4" /></svg>
    </button>
  {:else if addonAfter}<span class={parts['addon-after']}>{@render part(addonAfter)}</span>{/if}
</span>
