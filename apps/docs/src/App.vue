<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'

// URL scheme: /?example=<id>/<name>&theme=light|dark&motion=calm|expressive&look=calm|expressive&dir=ltr
const params = new URLSearchParams(location.search)
const theme = params.get('theme') === 'dark' ? 'dark' : 'light'
const motion = params.get('motion') === 'expressive' ? 'expressive' : 'calm'
const dir = params.get('dir') === 'rtl' ? 'rtl' : 'ltr'
const root = document.documentElement
root.dataset.theme = theme
root.dataset.motion = motion
// data-look is set only when asked for: without it the page carries no data-look attribute at all.
if (params.get('look') === 'expressive') root.dataset.look = 'expressive'
root.dir = dir

const loaders = import.meta.glob('./examples/*/*.vue')
const layerOn = motion === 'expressive' && root.dataset.look === 'expressive'
const toggleHref = () => {
  const next = new URLSearchParams(params)
  if (layerOn) { next.delete('motion'); next.delete('look') } else { next.set('motion', 'expressive'); next.set('look', 'expressive') }
  return `/?${next}`
}
const names = Object.keys(loaders).map((k) => k.replace('./examples/', '').replace('.vue', ''))
const selected = params.get('example')
const Example = computed(() => {
  const loader = selected ? loaders[`./examples/${selected}.vue`] : undefined
  return loader ? defineAsyncComponent(loader as never) : null
})
</script>

<template>
  <main data-example-root class="min-h-screen bg-bg text-ink">
    <component :is="Example" v-if="Example" />
    <nav v-else class="p-6" aria-label="Examples">
      <h1 class="text-lg font-semibold">Examples</h1>
      <!-- Expressive layer switch (data-motion and data-look). Shown on the index only, so example screenshots stay clean. -->
      <p class="mt-2 text-sm text-ink-muted">
        Expressive layer: <strong>{{ layerOn ? 'on' : 'off' }}</strong>
        <a class="ml-2 text-primary-ink underline" :href="toggleHref()">Turn {{ layerOn ? 'off' : 'on' }}</a>
      </p>
      <ul class="mt-3 space-y-1">
        <li v-for="n in names" :key="n">
          <a class="text-primary-ink underline" :href="`/?example=${n}${layerOn ? '&motion=expressive&look=expressive' : ''}`">{{ n }}</a>
        </li>
      </ul>
    </nav>
  </main>
  <!-- One host each for toasts, notifications and confirm dialogs, outside the example root: they sit on the viewport. -->
  <i-toast />
  <i-notification />
  <i-confirm />
</template>
