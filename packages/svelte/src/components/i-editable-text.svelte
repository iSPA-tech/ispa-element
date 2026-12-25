<!--
  What it does: Text that turns into a field when the visitor presses its pencil.
  Docs: https://element.ispa.tech/components/editable-text
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/editable-text.css'
  import { bemClasses, editableTextRecipe } from '@ispa-tech/element-core'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { behave, keepInStep, type Tag } from '../behaviour.svelte.ts'

  /** `id`, `class` and `style` go to the root; every other attribute goes to the input. */
  interface Props extends Omit<HTMLInputAttributes, 'type' | 'size' | 'value' | 'oncancel'> {
    value?: string
    /** The name of the field: it names the field and the pencil. */
    label: string
    /** The element that shows the text: `span`, `p`, `strong` or `h1` to `h6`. */
    as?: string
    /** An empty text is refused. Turn off to allow saving an empty text. */
    required?: boolean
    /** A returned string, or a promise of one, is an error: the field stays open with it. */
    onsave?: (value: string) => unknown
    oncancel?: () => void
  }
  let { value = $bindable(), label, as, required = true, onsave, oncancel, id, class: className, style, ...rest }: Props = $props()
  const look = bemClasses(editableTextRecipe)
  let tag = $state<Tag>()
  behave()
  const seen = keepInStep(() => tag, () => value)

  function onSave(event: Event) {
    const { value: next, wait } = (event as CustomEvent<{ value: string; wait: (answer: Promise<unknown>) => void }>).detail
    const answer = onsave?.(next)
    const promised = typeof (answer as PromiseLike<unknown> | undefined)?.then === 'function'
    if (promised || (typeof answer === 'string' && answer)) wait(Promise.resolve(answer))
  }
</script>

<!-- The tag moves the input into what it draws: a new label or element draws the whole tag again. -->
{#key `${as} ${label}`}
  <ispa-editable-text {id} class={[look.root, className]} {style} {as} bind:this={tag} {...{ 'onispa:save': onSave, 'onispa:cancel': () => oncancel?.() }}>
    <input {...rest} class={look.parts.input} type="text" aria-label={label} {required} bind:value={() => value, (next) => { value = next; seen() }} />
  </ispa-editable-text>
{/key}
