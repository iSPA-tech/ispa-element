<!--
  What it does: A message in a box, with an icon, a heading, an action and a button that takes it away.
  Docs: https://element.ispa.tech/components/alert
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/alert.css'
  import { alertRecipe, bemClasses, CLOSE_ICON, recipeValue, STATUS_ICONS } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    /** `default`, `info`, `success`, `warning`, `danger` (`error` is the same), or `none` for a class of your own. */
    variant?: string
    /** A heading. It makes the box and the icon larger. */
    title?: string | Snippet
    /** The level of the title in the outline of the page. Default 3. */
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
    /** Left border in the colour of the variant. */
    accent?: boolean
    /** False leaves the icon out. */
    showIcon?: boolean
    /** Content at the end, such as a button. */
    action?: Snippet
    /** End with a button that takes the alert away. */
    dismissible?: boolean
    /** Shown or not. The dismiss button sets it to false. */
    open?: boolean
    ondismiss?: () => void
  }
  let { variant, title, headingLevel = 3, accent, showIcon = true, action, dismissible, open = $bindable(true), ondismiss, class: className, children, ...rest }: Props = $props()
  const text = getTexts()
  const tone = $derived(recipeValue(alertRecipe, 'tone', variant === 'error' ? 'danger' : variant))
  const rich = $derived(Boolean(title))
  const look = $derived(
    bemClasses(alertRecipe, { tone, layout: rich ? 'rich' : 'plain', accent, beside: showIcon && !rich, 'beside-rich': showIcon && rich, pushed: !action }),
  )
  const parts = $derived(look.parts)
  behave()

  function onDismiss(event: Event) {
    event.preventDefault()
    open = false
    ondismiss?.()
  }
</script>

{#if open}
  <!-- Announced at once only when the person must act. -->
  <div role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'} {...rest} class={[look.root, className]} {...dismissible ? { 'onispa:dismiss': onDismiss } : {}}>
    <div class={parts.row}>
      {#if showIcon}<svg class={parts.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d={STATUS_ICONS[tone] ?? STATUS_ICONS.default} /></svg>{/if}
      <div class={parts.body}>
        {#if title}<svelte:element this={`h${headingLevel}`} class={parts.title}>{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}</svelte:element>{/if}
        <div class={parts.message}>{@render children?.()}</div>
      </div>
      {#if action}<div class={parts.action}>{@render action()}</div>{/if}
      {#if dismissible}
        <div class={parts.end}>
          <div class={parts.pull}>
            <button type="button" class={parts.dismiss} aria-label={text('ispa.alert.dismiss', 'Dismiss')}>
              <svg class={parts['dismiss-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d={CLOSE_ICON} /></svg>
            </button>
          </div>
        </div>
      {/if}
    </div>
  </div>
{/if}
