<script lang="ts">
  import { IDivider } from '@ispa-tech/element-svelte'

  const style = 'width: 320px'
</script>

<div class="p-6" style="font-size: 16px; line-height: 1.5; color: var(--color-ink)"><IDivider style={style} /><IDivider style={style} dashed /><IDivider style={style}>Or</IDivider><IDivider style={style} orientation="left">Left</IDivider><IDivider style={style} orientation="right" dashed>Right</IDivider><IDivider type="vertical" /><IDivider type="vertical" dashed /></div>
