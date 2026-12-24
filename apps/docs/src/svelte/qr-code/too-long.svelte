<script lang="ts">
  import { IQrCode } from '@ispa-tech/element-svelte'
</script>

<div class="p-6">
  <!-- Nothing stands here without the script. -->
  <IQrCode value={'a'.repeat(4000)} label="Too long" download>{#snippet children()}{/snippet}</IQrCode>
</div>
