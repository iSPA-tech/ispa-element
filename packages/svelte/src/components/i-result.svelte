<!--
  What it does: The outcome of a task, with an icon, a line of explanation and the next actions.
  Docs: https://element.ispa.tech/components/result
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/result.css'
  import { bemClasses, recipeValue, resultRecipe, STATUS_ICONS } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    /** `success`, `error`, `warning`, `info`, `404`, `403` or `500`; anything else renders as `info`. */
    status?: string
    /** The outcome. */
    title?: string | Snippet
    /** One line of explanation. */
    subTitle?: string | Snippet
    /** In place of the status icon. */
    icon?: Snippet
    /** Actions under the text. */
    extra?: Snippet
  }
  // The HTTP codes have no illustration: 404 and 403 read as a warning, 500 as an error.
  const CODES: Record<string, string> = { '500': 'error', '404': 'warning', '403': 'warning' }
  let { status = 'info', title, subTitle, icon, extra, class: className, children, ...rest }: Props = $props()
  const kind = $derived(recipeValue(resultRecipe, 'status', Object.hasOwn(CODES, status) ? CODES[status] : status))
  const look = $derived(bemClasses(resultRecipe, { status: kind }))
</script>

{#snippet part(content: string | Snippet)}{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}{/snippet}

<div {...rest} class={[look.root, className]}>
  <div class={look.parts.icon}>
    {#if icon}{@render icon()}{:else}<svg class={look.parts['icon-svg']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d={STATUS_ICONS[(kind === 'error' ? 'danger' : kind) as keyof typeof STATUS_ICONS]} /></svg>{/if}
  </div>
  {#if title}<h2 class={look.parts.title}>{@render part(title)}</h2>{/if}
  {#if subTitle}<p class={look.parts.subtitle}>{@render part(subTitle)}</p>{/if}
  {#if extra}<div class={look.parts.extra}>{@render extra()}</div>{/if}
  {#if children}<div class={look.parts.content}>{@render children()}</div>{/if}
</div>
