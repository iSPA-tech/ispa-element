<script lang="ts">
  import { IPagination } from '@ispa-tech/element-svelte'

  const href = (page: number) => `#page-${page}`
</script>

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="pagination-basic">
    <h2 id="pagination-basic" class="text-sm font-semibold">Links to pages, with a total</h2>
    <IPagination total={500} {href} showSizeChanger={false} showTotal={(total, [from, to]) => `${from}-${to} of ${total}`} />
  </section>

  <section class="space-y-2" aria-labelledby="pagination-small">
    <h2 id="pagination-small" class="text-sm font-semibold">Small, fewer items</h2>
    <IPagination current={6} total={200} {href} showSizeChanger={false} showLessItems size="xs" aria-label="Small pagination" />
  </section>
</div>
