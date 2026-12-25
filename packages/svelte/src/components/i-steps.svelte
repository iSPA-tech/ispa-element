<!--
  What it does: The steps of a task, with the one being worked on.
  Docs: https://element.ispa.tech/components/steps
-->
<script module lang="ts">
  import type { Snippet } from 'svelte'

  export interface IStep {
    key?: string
    title?: string | Snippet
    subTitle?: string | Snippet
    description?: string | Snippet
    /** `wait`, `process`, `finish` or `error`. Left out, it follows from `current`. */
    status?: string
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/step.css'
  import '@ispa-tech/element-css/steps.css'
  import { bemClasses, recipeValue, stepRecipe, stepsRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    items?: IStep[]
    /** The zero based step being worked on. */
    current?: number
    /** `default` or `small`. */
    size?: string
    /** The status of the current step. */
    status?: string
  }
  let { items = [], current = 0, size, status = 'process', class: className, ...rest }: Props = $props()
  const text = getTexts()
  const steps = bemClasses(stepsRecipe)
</script>

{#snippet part(content: string | Snippet | undefined)}{#if typeof content === 'function'}{@render content()}{:else}{content}{/if}{/snippet}

<div {...rest} class={[steps.root, className]}>
  <ol role="list" class={steps.parts.list}>
    {#each items as item, i (item.key ?? i)}
      {const state = $derived(recipeValue(stepRecipe, 'status', item.status ?? (i < current ? 'finish' : i === current ? status : 'wait')))}
      {const look = $derived(bemClasses(stepRecipe, { status: state, size }))}
      {const spoken = $derived(state === 'finish' ? text('ispa.steps.finish', 'Completed') : state === 'error' ? text('ispa.steps.error', 'Error') : '')}
      <li class={look.root} aria-current={state === 'process' || (i === current && state === 'error') ? 'step' : undefined}>
        <div class={look.parts.head}>
          <span class={look.parts.icon}>
            {#if state === 'finish' || state === 'error'}<svg class={look.parts.mark} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={state === 'finish' ? 'M4 10.5l4 4 8-9' : 'M5 5l10 10M15 5L5 15'} /></svg>{:else}{i + 1}{/if}
          </span>
          <span class={look.parts.title}>
            {#if spoken}<span class={look.parts.status}>{spoken}</span>{/if}<span>{@render part(item.title)}</span>{#if item.subTitle}<span class={look.parts.subtitle}>{@render part(item.subTitle)}</span>{/if}
          </span>
          <span class={look.parts.connector} aria-hidden="true"></span>
        </div>
        <div class={look.parts.description}>{@render part(item.description)}</div>
      </li>
    {/each}
  </ol>
</div>
