<!--
  What it does: A button that opens the share sheet of the device, or a small menu of share links and a copy-link item when the device has none.
  How to use it: props url, title, targets, native, copy, label; slots none; events none.
  Footprint: fluid, height one button row; the menu floats below it and adds nothing to the page height.
  Needs: copy-button.
  Docs: https://element.ispa.tech/components/share-button
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, type PropType } from 'vue'
import { canNativeShare, nativeShare, placeShareMenu, rovingKeys, shareTargets, type ShareTarget } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import ICopyButton from './i-copy-button.vue'

defineOptions({ name: 'IShareButton' })

const props = defineProps({
  /** The page to share. Left empty it is the current page. */
  url: { type: String, default: '' },
  /** The text that goes with the link: the post text of X, the subject of an email. */
  title: { type: String, default: '' },
  /** The services, in order: `facebook`, `x`, `linkedin`, `email`. */
  targets: { type: Array as PropType<ShareTarget[]>, default: () => ['facebook', 'x', 'linkedin', 'email'] },
  /** Open the share sheet of the device where the browser has one. */
  native: { type: Boolean, default: true },
  /** Add a copy-link item to the menu. */
  copy: { type: Boolean, default: true },
  /** The name of the button. Falls back to the string `ispa.share-button.label`. */
  label: { type: String, default: '' },
})

const config = useIspaConfig()
const root = ref<HTMLDetailsElement | null>(null)
const trigger = ref<HTMLElement | null>(null)

// Read after mount and again when the menu opens: a server render has no address, and an app may have moved to another page.
const here = ref('')
const readHere = () => (here.value = location.href)
const pageUrl = computed(() => props.url || here.value)
function onToggle() {
  readHere()
  if (root.value) placeShareMenu(root.value)
}
const name = computed(() => props.label || config.t('ispa.share-button.label', 'Share'))
const names: Record<ShareTarget, () => string> = {
  facebook: () => 'Facebook',
  x: () => 'X',
  linkedin: () => 'LinkedIn',
  email: () => config.t('ispa.share-button.email', 'Email'),
}
const links = computed(() => shareTargets(pageUrl.value, props.title, props.targets).map((t) => ({ ...t, text: names[t.id]() })))

const items = () => [...(root.value?.querySelectorAll<HTMLElement>('[data-part="menu"] a[href], [data-part="menu"] button') ?? [])]
function close(returnFocus = false) {
  if (!root.value?.open) return
  root.value.open = false
  if (returnFocus) trigger.value?.focus()
}

// With the Web Share API the button opens the share sheet and never the menu. A closed sheet is silent; a refusal
// falls back to the menu.
async function onTrigger(event: MouseEvent) {
  if (!props.native || !canNativeShare()) return
  event.preventDefault()
  readHere()
  if ((await nativeShare(pageUrl.value, props.title)) === 'failed' && root.value) root.value.open = true
}

function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || !root.value) return
  if (event.key === 'Escape' && root.value.open) {
    event.preventDefault()
    event.stopPropagation()
    close(true)
    return
  }
  const list = items()
  const at = list.indexOf(event.target as HTMLElement)
  if (event.target === trigger.value && event.key === 'ArrowDown' && !(props.native && canNativeShare())) {
    event.preventDefault()
    root.value.open = true
    // The menu is shown by the browser after this event, so the first item is focused a frame later.
    requestAnimationFrame(() => items()[0]?.focus())
    return
  }
  if (at < 0) return
  const next = rovingKeys(event, at, list.length)
  if (next === null) return
  event.preventDefault()
  list[next]?.focus()
}

// The focus left the component by Tab: close. A press outside is handled by the document listener below.
function onFocusout(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (next && !root.value?.contains(next)) close()
}
// The link has been followed by the time the menu closes.
const afterLink = () => void setTimeout(() => close(true))
const onPress = (event: Event) => {
  if (root.value?.open && !root.value.contains(event.target as Node)) close()
}
onMounted(() => {
  readHere()
  document.addEventListener('pointerdown', onPress)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPress))
</script>

<template>
  <details ref="root" class="i-share-button relative inline-block" @keydown="onKeydown" @focusout="onFocusout" @toggle="onToggle">
    <summary
      ref="trigger"
      class="inline-flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-md bg-surface px-3 text-sm font-medium text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden"
      data-part="trigger"
      @click="onTrigger"
    >
      <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M13 4.5a2.5 2.5 0 11.702 1.737L6.97 9.604a2.518 2.518 0 010 .792l6.733 3.367a2.5 2.5 0 11-.671 1.341l-6.733-3.367a2.5 2.5 0 110-3.475l6.733-3.366A2.52 2.52 0 0113 4.5z" /></svg>
      {{ name }}
    </summary>
    <div class="absolute start-0 [[data-side=end]>&]:start-auto [[data-side=end]>&]:end-0 top-full z-(--z-float) mt-1 w-max min-w-48 max-w-[calc(100vw-2rem)] animate-fade-in rounded-lg bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border" data-part="menu">
      <ul class="grid">
        <li v-for="link in links" :key="link.id">
          <a
            class="flex min-h-11 w-full items-center rounded-md px-3 hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
            :href="link.href"
            :target="link.id === 'email' ? undefined : '_blank'"
            :rel="link.id === 'email' ? undefined : 'noopener noreferrer'"
            :data-target="link.id"
            @click="afterLink"
          >{{ link.text }}</a>
        </li>
        <!-- The copy row looks like the link rows above it (and like the menu of add-to-calendar). -->
        <li v-if="copy" class="flex [&_.i-copy-button]:w-full [&_button]:min-h-11 [&_button]:w-full [&_button]:justify-start [&_button]:rounded-md [&_button]:px-3 [&_button:hover]:bg-surface-hover">
          <ICopyButton :value="pageUrl" variant="text" size="md" :label="config.t('ispa.share-button.copy', 'Copy link')" :copied-label="config.t('ispa.share-button.copied', 'Link copied')" />
        </li>
      </ul>
    </div>
  </details>
</template>
