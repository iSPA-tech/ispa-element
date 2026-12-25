<script lang="ts">
  import { ICollapse } from '@ispa-tech/element-svelte'

  const items = [{ key: 'shipping', header: 'Shipping', extra: '2 days', content: 'Ships in two days.' }, { key: 'returns', header: 'Returns', content: 'Thirty days to return.' }]
  const looks = [{ size: 'base' }, { size: 'xs', bordered: false }, { size: 'lg' }, { size: 'base', ghost: true }]
</script>

<div class="p-6" style="font-size: 16px; line-height: 1.5; color: var(--color-ink)">
  {#each looks as look}<ICollapse {...look} style="width: 320px" open={['shipping']} {items} />{/each}
</div>
