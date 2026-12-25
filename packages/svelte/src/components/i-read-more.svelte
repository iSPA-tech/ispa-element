<!--
  What it does: A block of text cut to a number of lines, with a button that shows the rest and takes it back.
  Docs: https://element.ispa.tech/components/read-more
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/read-more.css'
  import { bemClasses, readMoreRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** How many lines show while collapsed. */
    lines?: number
    moreLabel?: string
    lessLabel?: string
  }
  let { lines = 3, moreLabel, lessLabel, class: className, children, ...rest }: Props = $props()
  const text = getTexts()
  const { root, parts } = bemClasses(readMoreRecipe)
  behave()
</script>

<ispa-read-more {...rest} class={[root, className]} less-label={lessLabel ?? text('ispa.read-more.less', 'Show less')}>
  <div class={parts.body} style={`--lines: ${lines}`}>{@render children?.()}</div>
  <div class={parts.row}><button type="button" class={parts.toggle} hidden>{moreLabel ?? text('ispa.read-more.more', 'Read more')}</button></div>
</ispa-read-more>
