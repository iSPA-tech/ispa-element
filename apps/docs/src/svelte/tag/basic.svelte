<script lang="ts">
  import { ITag } from '@ispa-tech/element-svelte'

  const states = [['default', 'Default'], ['success', 'Published'], ['processing', 'Sending'], ['warning', 'Expires soon'], ['error', 'Failed']]
  const palette = ['magenta', 'red', 'volcano', 'orange', 'gold', 'lime', 'green', 'cyan', 'blue', 'geekblue', 'purple', 'pink']
  const custom = ['#1e3a8a', '#ffd700', '#22c55e', 'rgb(220, 38, 38)']
  const row = 'display: flex; flex-wrap: wrap; row-gap: 8px;'
  let tags = $state(['Draft', 'Needs review', 'Scheduled'])
</script>

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="tag-states">
    <h2 id="tag-states" class="text-sm font-semibold">States</h2>
    <div style={row}>
      {#each states as [color, text] (color)}<ITag {color}>{text}</ITag>{/each}
      <ITag color="success" bordered={false}>No border</ITag>
    </div>
  </section>
  <section class="space-y-2" aria-labelledby="tag-palette">
    <h2 id="tag-palette" class="text-sm font-semibold">Palette names</h2>
    <div style={row}>
      {#each palette as color (color)}<ITag {color}>{color}</ITag>{/each}
    </div>
  </section>
  <section class="space-y-2" aria-labelledby="tag-custom">
    <h2 id="tag-custom" class="text-sm font-semibold">Custom colours</h2>
    <p class="text-sm text-ink-muted">The text is black or white, whichever reads better on the fill.</p>
    <div style={row}>
      {#each custom as color (color)}<ITag {color}>{color}</ITag>{/each}
    </div>
  </section>
  <section class="space-y-2" aria-labelledby="tag-close">
    <h2 id="tag-close" class="text-sm font-semibold">Closable</h2>
    <div style={row}>
      {#each tags as text (text)}<ITag color="blue" closable onclose={() => (tags = tags.filter((one) => one !== text))}>{text}</ITag>{/each}
    </div>
    <p class="text-sm text-ink-muted" data-testid="left">Tags left: {tags.length}</p>
  </section>
</div>
