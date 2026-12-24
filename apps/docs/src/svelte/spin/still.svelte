<script lang="ts">
  import { ISpin } from '@ispa-tech/element-svelte'
</script>

<div class="flex flex-wrap items-start gap-8 p-6" style="font-size: 16px; line-height: 1.5; color: var(--color-ink)">
  <!-- The picture needs a ring that stands still; a style element of a component would be scoped to it. -->
  {@html '<style>.ispa-spin__indicator { animation: none !important; }</style>'}
  <ISpin size="small" />
  <ISpin />
  <ISpin size="large" />
  <ISpin tip="Loading orders" />
  <ISpin tip="Refreshing" style="width: 240px; height: 96px"><div>Content</div></ISpin>
</div>
