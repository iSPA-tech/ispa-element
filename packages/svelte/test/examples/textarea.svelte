<script lang="ts">
  import { ITextarea } from '@ispa-tech/element-svelte'

  let note = $state('Call first')
</script>

<ITextarea bind:value={note} name="note" aria-label="Note" autoSize={{ minRows: 2, maxRows: 5 }} />
