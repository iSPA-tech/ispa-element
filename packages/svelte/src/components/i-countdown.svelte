<!--
  What it does: The time left until a date, in days, hours, minutes and seconds, ticking every second, with the date written below.
  The children are what shows without the script. Docs: https://element.ispa.tech/components/countdown
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/countdown.css'
  import { bemClasses, countdownRecipe, type CountdownUnit } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** The moment to count down to: an ISO 8601 string with an offset, epoch ms or a Date. */
    to: string | number | Date
    /** The boxes to show. */
    units?: CountdownUnit[]
    /** Accessible name. */
    label?: string
    /** Write the target date under the boxes. */
    showDate?: boolean
    /** BCP 47 locale for the date and the words. */
    locale?: string
    /** `default` or `flip`. */
    look?: string
    /** The time ran out while the page was open. */
    onfinish?: () => void
  }
  let { to, units, label, showDate = true, locale, look, onfinish, class: className, children, ...rest }: Props = $props()
  const text = getTexts()
  const { root } = bemClasses(countdownRecipe, { look: false })
  behave()
  const heard = { 'onispa:finish': () => onfinish?.() }
</script>

<ispa-countdown
  {...rest}
  class={[root, className]}
  to={to instanceof Date ? to.toISOString() : to}
  units={units?.join(' ')}
  look={look === 'flip' ? look : undefined}
  label={label ?? (text('ispa.countdown.label', '') || undefined)}
  {locale}
  show-date={showDate ? undefined : 'false'}
  {...heard}
>{@render children?.()}</ispa-countdown>
