<script lang="ts">
  import { ICard } from '@ispa-tech/element-svelte'

  const style = 'width: 320px; font-size: 14px; line-height: 20px'
</script>

<div class="space-y-6 p-6">
  <ICard style={style} title="Delivery" extra="Edit">Ships in two days.</ICard>
  <ICard style={style} size="small" title="Small card" extra="Plain extra">Tighter bar and body.</ICard>
  <ICard style={style} title="Loading" loading />
</div>
