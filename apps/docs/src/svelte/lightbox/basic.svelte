<script lang="ts">
  import { ILightbox } from '@ispa-tech/element-svelte'

  // A picture drawn in its own address: a coloured box with its name.
  const picture = (width: number, height: number, color: string, text: string, size: number, whole: boolean) => {
    const box = whole ? ` width='${width}' height='${height}'` : ''
    const svg = `<svg xmlns='http://www.w3.org/2000/svg'${box} viewBox='0 0 ${width} ${height}'><rect width='${width}' height='${height}' fill='${color}'/><text x='${width / 2}' y='${height / 2}' text-anchor='middle' font-size='${size}' fill='white' font-family='sans-serif'>${text}</text></svg>`
    return `data:image/svg+xml,${encodeURIComponent(svg).replaceAll("'", '%27').replaceAll('%2F', '/')}`
  }
  const pictures = [
    { alt: 'Sunrise over the bay', color: '#6366f1', caption: 'Sunrise' },
    { alt: 'A quiet street', color: '#0ea5e9' },
    { alt: 'Market stall', color: '#10b981', caption: 'Market' },
    { alt: 'Harbour at night', color: '#f59e0b', caption: 'Harbour' },
    { alt: 'Rice terraces', color: '#ef4444', caption: 'Terraces' },
    { alt: 'Old bridge', color: '#8b5cf6' },
  ]
  const items = pictures.map(({ alt, color, caption }) => ({ alt, caption, width: 400, height: 300, src: picture(1600, 1200, color, alt, 133, true), thumb: picture(400, 300, color, alt, 33, false) }))
</script>

<div class="max-w-3xl p-6">
  <ILightbox {items} gridStyle="width: min(720px, 100%)" />
</div>
