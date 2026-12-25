<script lang="ts">
  import { IButton } from '@ispa-tech/element-svelte'

  const variants = ['default', 'primary', 'ghost', 'success', 'warning', 'danger', 'info']
  // Only the Vue button has these names, for old pages. They hold the place here, so that the picture can be compared.
  const palette = [
    ['gray', 'bg-gray-50 text-gray-600 inset-ring-gray-500/10 hover:bg-gray-100 dark:bg-gray-400/10 dark:text-gray-400 dark:inset-ring-gray-400/20 dark:hover:bg-gray-400/20'],
    ['red', 'bg-red-50 text-red-700 inset-ring-red-600/10 hover:bg-red-100 dark:bg-red-400/10 dark:text-red-400 dark:inset-ring-red-400/20 dark:hover:bg-red-400/20'],
    ['yellow', 'bg-yellow-50 text-yellow-800 inset-ring-yellow-600/20 hover:bg-yellow-100 dark:bg-yellow-400/10 dark:text-yellow-500 dark:inset-ring-yellow-400/20 dark:hover:bg-yellow-400/20'],
    ['green', 'bg-green-50 text-green-700 inset-ring-green-600/20 hover:bg-green-100 dark:bg-green-400/10 dark:text-green-400 dark:inset-ring-green-400/20 dark:hover:bg-green-400/20'],
    ['blue', 'bg-blue-50 text-blue-700 inset-ring-blue-700/10 hover:bg-blue-100 dark:bg-blue-400/10 dark:text-blue-400 dark:inset-ring-blue-400/30 dark:hover:bg-blue-400/20'],
    ['indigo', 'bg-indigo-50 text-indigo-700 inset-ring-indigo-700/10 hover:bg-indigo-100 dark:bg-indigo-400/10 dark:text-indigo-400 dark:inset-ring-indigo-400/30 dark:hover:bg-indigo-400/20'],
    ['purple', 'bg-purple-50 text-purple-700 inset-ring-purple-700/10 hover:bg-purple-100 dark:bg-purple-400/10 dark:text-purple-400 dark:inset-ring-purple-400/30 dark:hover:bg-purple-400/20'],
    ['pink', 'bg-pink-50 text-pink-700 inset-ring-pink-700/10 hover:bg-pink-100 dark:bg-pink-400/10 dark:text-pink-400 dark:inset-ring-pink-400/20 dark:hover:bg-pink-400/20'],
  ]
  const look = (colours: string) => `inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all ${colours} px-2.5 py-1.5 text-xs rounded-md expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px`
  const gear = 'M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z'
  const check = 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z'
</script>

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="button-semantic">
    <h2 id="button-semantic" class="text-sm font-semibold">Variants</h2>
    <div class="flex flex-wrap items-center gap-2">
      {#each variants as variant (variant)}<IButton size="sm" {variant}>{variant}</IButton>{/each}
    </div>
    <div class="flex flex-wrap items-center gap-2">
      {#each variants as variant (variant)}<IButton size="sm" {variant} disabled>{variant}</IButton>{/each}
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="button-palette">
    <h2 id="button-palette" class="text-sm font-semibold">Palette colours (existing call sites)</h2>
    <div class="flex flex-wrap items-center gap-2">
      {#each palette as [name, colours] (name)}<button class={look(colours!)} type="button">{name}</button>{/each}
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="button-sizes">
    <h2 id="button-sizes" class="text-sm font-semibold">Sizes and shapes</h2>
    <div class="flex flex-wrap items-center gap-2">
      {#each ['xs', 'sm', 'md', 'lg'] as size (size)}<IButton {size} variant="primary">Size {size}</IButton>{/each}
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <IButton size="sm" shape="flat">Flat</IButton>
      <IButton size="sm">Default</IButton>
      <IButton size="sm" shape="circle">Circle</IButton>
      <IButton size="sm" shape="circle" aria-label="Settings" title="Settings" icon={gear} />
      <IButton size="sm" variant="primary" icon={check}>Save changes</IButton>
    </div>
    <IButton size="sm" block>Block button</IButton>
  </section>
</div>
