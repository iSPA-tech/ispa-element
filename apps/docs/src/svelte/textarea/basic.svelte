<script lang="ts">
  import { ITextarea } from '@ispa-tech/element-svelte'
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="textarea-rows">
    <h2 id="textarea-rows" class="text-sm font-semibold">Rows</h2>
    <ITextarea rows={3} aria-label="Note" value="Ghi chú cho biên tập viên." />
    <ITextarea rows={1} aria-label="One row" data-testid="one-row" value="One row is as tall as an input" />
  </section>

  <section class="space-y-2" aria-labelledby="textarea-auto">
    <h2 id="textarea-auto" class="text-sm font-semibold">Grows with the text, two to five rows</h2>
    <ITextarea autoSize={{ minRows: 2, maxRows: 5 }} aria-label="Description" data-testid="grows" value="Dòng một" />
  </section>

  <section class="space-y-2" aria-labelledby="textarea-count">
    <h2 id="textarea-count" class="text-sm font-semibold">Count and states</h2>
    <ITextarea showCount maxlength={200} placeholder="Up to 200 characters" aria-label="Summary" data-testid="summary" />
    <ITextarea status="error" aria-label="With an error" value="Too short" />
    <ITextarea disabled aria-label="Disabled" value="Cannot edit" />
  </section>
</div>
