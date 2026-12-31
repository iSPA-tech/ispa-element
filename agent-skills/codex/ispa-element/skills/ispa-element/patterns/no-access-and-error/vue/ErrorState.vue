<script setup lang="ts">
// The page for "not allowed", "not there" and "the server failed": what happened, and what the person can do now.
import { IButton } from '@ispa-tech/element-vue'
import { computed, onMounted, ref } from 'vue'

const texts = {
  403: { title: 'You do not have access', text: 'Your account may not open this page. Ask an administrator if you need it.' },
  404: { title: 'Page not found', text: 'The address may be wrong, or the page was removed.' },
  500: { title: 'Something went wrong', text: 'The server failed. Your last change may not be saved.' },
} as const

const props = defineProps<{
  status: 403 | 404 | 500
  /** The page that always works. */
  home: string
  /** Given for a request that can be repeated. */
  retry?: () => Promise<unknown>
  /** What the server calls this failure, to quote to support. */
  reference?: string
}>()

const page = computed(() => texts[props.status])
const heading = ref<HTMLElement>()
const busy = ref(false)
const stillFails = ref(false)
onMounted(() => heading.value?.focus())

async function again() {
  if (busy.value) return
  busy.value = true
  stillFails.value = false
  try {
    await props.retry?.()
  } catch {
    stillFails.value = true
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="mx-auto flex max-w-md flex-col items-start gap-3 py-10">
    <p class="text-sm font-semibold text-ink-muted">Error {{ status }}</p>
    <h1 ref="heading" tabindex="-1" class="rounded-md text-xl font-semibold">{{ page.title }}</h1>
    <p class="text-sm text-ink-muted">{{ page.text }}</p>
    <p v-if="reference" class="text-sm text-ink-muted">Reference: <code class="break-all">{{ reference }}</code></p>
    <div class="flex flex-wrap gap-2">
      <IButton v-if="retry" variant="primary" :loading="busy" @click="again">Try again</IButton>
      <IButton :href="home" :variant="retry ? 'default' : 'primary'">Back to home</IButton>
    </div>
    <p role="status" class="text-sm text-ink-muted">{{ stillFails ? 'It still does not work. Try again later.' : '' }}</p>
  </section>
</template>
