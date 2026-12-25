<script lang="ts">
  import { IButton } from '@ispa-tech/element-svelte'

  const home = 'M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z'
</script>

<div class="space-y-4 p-6">
  <p class="text-sm text-ink-muted">
    With <code>to</code> the button renders a link. This page has no router, so it falls back to a plain anchor.
  </p>
  <div class="flex flex-wrap items-center gap-2">
    <IButton size="sm" href="/?example=button/variants">Link from "to"</IButton>
    <IButton size="sm" variant="primary" href="/?example=button/loading">Anchor with href</IButton>
    <IButton size="sm" variant="ghost" href="/?example=button/variants" icon={home}>Ghost link</IButton>
    <!-- A link is disabled by leaving out its address. -->
    <IButton size="sm" href="/?example=button/variants" disabled>Disabled link</IButton>
  </div>
</div>
