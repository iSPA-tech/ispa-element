<script lang="ts">
  import { IReadMore } from '@ispa-tech/element-svelte'

  const style = 'max-width: 400px; margin-top: 8px; font-size: 14px; line-height: 20px; color: var(--color-ink-muted)'
  const texts = [
    { title: 'About the studio', text: 'Lan Anh opened the studio in 2019 with two treatment rooms and a small team. Today it has five rooms, a shop and a training space for therapists. Guests come for facials, massage and body care, and many stay for the quiet courtyard where tea is served after every visit. The team trains every month, keeps the menu short on purpose and writes each treatment plan by hand after a short talk with the guest.' },
    { title: 'Opening hours', text: 'Open every day from 9 am to 8 pm.' },
  ]
</script>

<div class="grid max-w-md gap-8 p-6">
  {#each texts as { title, text }}
    <div>
      <h2 class="text-lg font-semibold text-ink">{title}</h2>
      <IReadMore {style}>{text}</IReadMore>
    </div>
  {/each}
</div>
