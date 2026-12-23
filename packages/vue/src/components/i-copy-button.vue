<!--
  What it does: A button that copies a value or the text of another element to the clipboard, then says so for a moment with a check mark and a spoken confirmation.
  How to use it: props value, target, variant, size, label, copiedLabel, failedLabel, timeout, disabled; slots default; events copy, error.
  Footprint: fluid, height the height of the chosen button size.
  Needs: button, icon.
  Docs: https://element.ispa.io/components/copy-button
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { copyText } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import { CLOSE_ICON } from '../icons'
import IButton from './i-button.vue'

defineOptions({ name: 'ICopyButton' })

const props = defineProps({
  /** The text to copy. */
  value: { type: String, default: '' },
  /** CSS selector of an element whose text is copied when there is no `value`. */
  target: { type: String, default: '' },
  /** A `button` variant. */
  variant: { type: String, default: 'default' },
  /** A `button` size. */
  size: { type: String, default: 'sm' },
  /** Visible label and accessible name. Falls back to the string `ispa.copy-button.copy`. */
  label: { type: String, default: '' },
  /** Label while copied. Falls back to `ispa.copy-button.copied`. */
  copiedLabel: { type: String, default: '' },
  /** Label when the browser refused. Falls back to `ispa.copy-button.failed`. */
  failedLabel: { type: String, default: '' },
  /** Milliseconds the copied state stays. */
  timeout: { type: Number, default: 2000 },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits<{ (e: 'copy', text: string): void; (e: 'error'): void }>()

const config = useIspaConfig()
const state = ref<'idle' | 'copied' | 'failed'>('idle')
let timer: ReturnType<typeof setTimeout> | null = null

const labels = computed(() => ({
  idle: props.label || config.t('ispa.copy-button.copy', 'Copy'),
  copied: props.copiedLabel || config.t('ispa.copy-button.copied', 'Copied'),
  failed: props.failedLabel || config.t('ispa.copy-button.failed', 'Copy failed, select the text'),
}))
const current = computed(() => labels.value[state.value])
// A visible state change is also spoken; idle says nothing.
const announcement = computed(() => (state.value === 'idle' ? '' : current.value))

function selectTarget() {
  const el = props.target ? document.querySelector(props.target) : null
  const selection = window.getSelection()
  if (!el || !selection) return
  const range = document.createRange()
  range.selectNodeContents(el)
  selection.removeAllRanges()
  selection.addRange(range)
}

async function run() {
  const text = props.value || (props.target ? (document.querySelector(props.target)?.textContent ?? '') : '')
  const ok = await copyText(text)
  if (timer) clearTimeout(timer)
  if (ok) {
    state.value = 'copied'
    emit('copy', text)
  } else {
    state.value = 'failed'
    selectTarget()
    emit('error')
  }
  timer = setTimeout(() => (state.value = 'idle'), props.timeout)
}
onBeforeUnmount(() => timer && clearTimeout(timer))
</script>

<template>
  <span class="i-copy-button group inline-flex" :data-state="state">
    <IButton :variant="variant" :size="size" :disabled="disabled" :aria-label="$slots.default ? labels.idle : undefined" @click="run">
      <template #icon>
        <span class="relative grid size-4 place-items-center" aria-hidden="true">
          <svg class="absolute size-4 scale-100 opacity-100 group-data-[state=copied]:scale-50 group-data-[state=copied]:opacity-0 group-data-[state=failed]:opacity-0 expressive:transition-[scale,opacity] expressive:duration-fast expressive:ease-spring" viewBox="0 0 20 20" fill="currentColor"><path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" /><path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.44A1.5 1.5 0 008.378 6H4.5z" /></svg>
          <svg class="absolute size-4 scale-50 opacity-0 group-data-[state=copied]:scale-100 group-data-[state=copied]:opacity-100 expressive:transition-[scale,opacity] expressive:duration-fast expressive:ease-spring" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" /></svg>
          <svg class="absolute hidden size-4 text-danger-ink group-data-[state=failed]:block" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" /></svg>
        </span>
      </template>
      <slot>{{ current }}</slot>
    </IButton>
    <span class="sr-only" role="status" aria-live="polite" data-part="live-region">{{ announcement }}</span>
  </span>
</template>
