<!--
  What it does: Choice of one or several options from a list, with a search and a clear button. Without them it is the browser's own list.
  Docs: https://element.ispa.tech/components/select
-->
<script module lang="ts">
  export interface ISelectOption {
    label: string
    value: string | number
    disabled?: boolean
  }
  export interface ISelectGroup {
    label: string
    options: ISelectOption[]
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/select.css'
  import { bemClasses, selectRecipe } from '@ispa-tech/element-core'
  import type { HTMLSelectAttributes } from 'svelte/elements'
  import { behave, keepInStep, restored, type Tag } from '../behaviour.svelte.ts'

  type Value = string | number | null | undefined
  /** `class` and `style` go to the root; every other attribute goes to the native select. */
  interface Props extends Omit<HTMLSelectAttributes, 'size' | 'value'> {
    options?: Array<ISelectOption | ISelectGroup>
    /** The value of an option, or a list of them with `multiple`. */
    value?: Value | Array<string | number>
    /** `xs`, `sm`, `base`, `md` or `lg`. */
    size?: string
    /** `error` or `warning`. */
    status?: string
    /** False is the list of the browser. */
    drawn?: boolean
    /** Type to find an option. */
    showSearch?: boolean
    allowClear?: boolean
    placeholder?: string
    /** What the list says when no option fits. */
    emptyText?: string
  }
  let {
    options = [], value = $bindable(), size, status, drawn = true, showSearch = false, allowClear = false, placeholder, emptyText, class: className, style, children, multiple, ...rest
  }: Props = $props()
  const look = $derived(bemClasses(selectRecipe, { size, tone: status === 'error' ? 'default' : status }))
  const own = $derived(drawn ? { searchable: showSearch ? '' : undefined, clearable: allowClear ? '' : undefined, placeholder, 'empty-text': emptyText } : {})
  const flat = $derived(options.map((one) => ('options' in one ? one : { label: '', options: [one] })))
  // Without this option a browser chooses the first one by itself, and a field could not be emptied.
  const blank = $derived(!multiple && drawn && !options.some((one) => !('options' in one) && one.value === '') && (allowClear || value === undefined || value === null || value === ''))
  const shared = $derived({ 'aria-invalid': status === 'error' ? ('true' as const) : undefined, ...rest, class: look.parts.native })

  let tag = $state<Tag>()
  behave()
  keepInStep(() => tag, () => value, () => [options, rest.disabled, size, showSearch, allowClear])
  restored(() => tag, () => value, () => {
    const all = options.flatMap((one) => ('options' in one ? one.options : [one]))
    const select = tag!.querySelector('select')!
    // The options that the page wrote as children have a text for a value.
    const on = Array.from(select.selectedOptions, (option) => all.find((one) => String(one.value) === option.value)?.value ?? option.value)
    if (!multiple) return void (value = on[0])
    // In the order that the page has, with the values that have no option.
    const has = (list: Array<string | number>, own: string | number) => list.some((one) => String(one) === String(own))
    const known = Array.from(select.options, (option) => option.value)
    const now = Array.isArray(value) ? value : []
    value = [...now.filter((own) => has(on, own) || !known.includes(String(own))), ...on.filter((own) => !has(now, own))]
  })
</script>

{#snippet list()}
  {#if blank}<option value=""></option>{/if}
  {#each flat as group}
    {#if group.label}
      <optgroup label={group.label}>{#each group.options as one (one.value)}<option value={one.value} disabled={one.disabled}>{one.label}</option>{/each}</optgroup>
    {:else}
      {#each group.options as one (one.value)}<option value={one.value} disabled={one.disabled}>{one.label}</option>{/each}
    {/if}
  {/each}
  {@render children?.()}
{/snippet}

<svelte:element this={drawn ? 'ispa-select' : 'span'} {...own} class={[look.root, className]} {style} bind:this={tag}>
  <span class={look.parts.field}>
    {#if multiple}
      <select {...shared} multiple bind:value>{@render list()}</select>
    {:else}
      <select {...shared} bind:value>{@render list()}</select>
    {/if}
    <span class={look.parts.suffix}><svg class={look.parts.arrow} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8l5 5 5-5" /></svg></span>
  </span>
</svelte:element>
