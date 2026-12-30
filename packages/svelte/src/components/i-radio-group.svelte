<!--
  What it does: Radios that share one name, as dots or as cards.
  Docs: https://element.ispa.tech/components/radio-group
-->
<script module lang="ts">
  export interface IRadioOption {
    value: string | number
    label?: string
    disabled?: boolean
    /** Cards only: a second line, and a text at the end. */
    description?: string
    extra?: string
    /** Any `data-…` attribute of this radio. */
    [attribute: `data-${string}`]: string | undefined
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/radio.css'
  import '@ispa-tech/element-css/radio-group.css'
  import '@ispa-tech/element-css/radio-card.css'
  import { bemClasses, radioCardRecipe, radioGroupRecipe, radioRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { restored } from '../behaviour.svelte.ts'

  /** `required` and the two messages of `IForm` go to the radios; every other attribute goes to the group. */
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange'> {
    options: IRadioOption[]
    value?: string | number | null
    /** The name the radios share. One is made up when the page gives none. */
    name?: string
    disabled?: boolean
    required?: boolean
    'data-value-missing'?: string
    'data-message'?: string
    /** `row` or `column`. */
    layout?: string
    /** `default` or `card`. */
    look?: 'default' | 'card'
    /** Cards: columns from 640px up. */
    cols?: number
    onchange?: (value: string | number) => void
  }
  const id = $props.id()
  let {
    options, value = $bindable(), name = `ispa-radio-${id}`, disabled, required, 'data-value-missing': missing, 'data-message': message, layout = 'row', look,
    cols = 1, onchange, class: className, style, ...rest
  }: Props = $props()
  const cards = $derived(look === 'card')
  const group = $derived(bemClasses(radioGroupRecipe, { layout: cards ? 'cards' : layout }))
  const card = bemClasses(radioCardRecipe)
  const dot = bemClasses(radioRecipe)
  const data = (option: IRadioOption) => Object.fromEntries(Object.entries(option).filter(([key]) => key.startsWith('data-')))
  const shared = $derived({ name, required, 'data-value-missing': missing, 'data-message': message })
  let box = $state<HTMLDivElement>()
  restored(() => box, () => {
    const chosen = box!.querySelector<HTMLInputElement>('input:checked')?.value
    if (chosen !== undefined && chosen !== String(value)) value = options.find((option) => String(option.value) === chosen)?.value
  })
</script>

<div role="radiogroup" {...rest} class={[group.root, className]} bind:this={box} style={cards ? [`--cols: ${cols}`, style].filter(Boolean).join('; ') : style}>
  {#each options as option (option.value)}
    <label class={cards ? card.root : dot.root}>
      <input
        {...shared}
        type="radio"
        class={cards ? card.parts.input : dot.parts.input}
        value={option.value}
        disabled={disabled || option.disabled}
        {...data(option)}
        bind:group={value}
        onchange={() => onchange?.(option.value)}
      />
      {#if cards}
        <span class={card.parts.text}>
          <span class={card.parts.label}>{option.label ?? String(option.value)}</span>
          {#if option.description}<span class={card.parts.description}>{option.description}</span>{/if}
        </span>
        {#if option.extra}<span class={card.parts.extra}>{option.extra}</span>{/if}
      {:else}
        <span class={dot.parts.label}>{option.label ?? String(option.value)}</span>
      {/if}
    </label>
  {/each}
</div>
