<!--
  What it does: Formatted number that animates to a new value, by counting up or by rolling its digits like an odometer.
  Docs: https://element.ispa.tech/components/count
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/count.css'
  import { bemClasses, countRecipe } from '@ispa-tech/element-core'
  import { untrack } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'

  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    value?: number | null
    /** `countup` or `odometer`. */
    mode?: 'countup' | 'odometer'
    format?: Intl.NumberFormatOptions
    /** Shown when there is no number. */
    placeholder?: string
    /** A duration token: `fast`, `base`, `slow` and so on. */
    duration?: string
    /** BCP 47 locale for the number. */
    locale?: string
  }
  let { value = null, mode, format, placeholder = '—', duration, locale, class: className, ...rest }: Props = $props()
  const amount = $derived(Number.isFinite(value) ? value : null)
  const { root } = bemClasses(countRecipe, { duration: false })
  // The tag takes the text over and follows `value` by itself, so this is the text of the first render only.
  const first = untrack(() => (amount === null ? placeholder : new Intl.NumberFormat(locale ?? 'en-US', format).format(amount)))
  behave()
</script>

<ispa-count {...rest} class={[root, className]} value={amount ?? undefined} mode={mode === 'odometer' ? mode : undefined} {duration} {locale} format={format && JSON.stringify(format)}>{first}</ispa-count>
