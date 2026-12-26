<script lang="ts">
  import { IAvatar } from '@ispa-tech/element-svelte'

  const picture = 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2040%22%3E%3Crect%20width%3D%2240%22%20height%3D%2240%22%20fill%3D%22%230e7490%22%2F%3E%3Ccircle%20cx%3D%2220%22%20cy%3D%2216%22%20r%3D%227%22%20fill%3D%22%23e0f2fe%22%2F%3E%3Cpath%20d%3D%22M6%2040c0-9%206-13%2014-13s14%204%2014%2013z%22%20fill%3D%22%23e0f2fe%22%2F%3E%3C%2Fsvg%3E'
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="av-sizes">
    <h2 id="av-sizes" class="text-sm font-semibold">Sizes: small, default, large and 72px</h2>
    <div class="flex items-center gap-3" data-testid="sizes">
      <IAvatar size="small" alt="Small" src={picture} />
      <IAvatar alt="Default" src={picture} />
      <IAvatar size="large" alt="Large" src={picture} />
      <IAvatar size={72} alt="72 pixels" src={picture} />
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="av-fallback">
    <h2 id="av-fallback" class="text-sm font-semibold">Without a picture, or when it fails</h2>
    <div class="flex items-center gap-3" data-testid="fallbacks">
      <IAvatar alt="Minh Vuong">MV</IAvatar>
      <IAvatar alt="Broken picture">BP</IAvatar>
      <IAvatar />
      <IAvatar size={48} shape="square">SQ</IAvatar>
      <IAvatar size={64} alt="Large initials">LI</IAvatar>
    </div>
  </section>
</div>
