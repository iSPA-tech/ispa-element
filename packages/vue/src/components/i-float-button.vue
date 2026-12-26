<!--
  What it does: Round buttons fixed to a corner of the screen for contact actions such as a call, a chat or an email, alone or behind one button that opens them.
  How to use it: props items, position, group, label; slots none; events select.
  Footprint: fixed, min-width 48px, height 48px for each button, and 12px between them.
  Needs: icon.
  Docs: https://element.ispa.tech/components/float-button
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, type PropType } from 'vue'
import { safeHref, watchFloatOffset } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import IIcon from './i-icon.vue'

defineOptions({ name: 'IFloatButton' })

type FloatButtonItem = { label: string; href?: string; icon?: string; path?: string; tone?: 'primary' | 'neutral' | 'success' }

const props = defineProps({
  /** The buttons: a link when it has an `href`, otherwise a button that fires `select`. */
  items: { type: Array as PropType<FloatButtonItem[]>, default: () => [] },
  /** `end` or `start`: the side of the bottom corner, in the reading direction. */
  position: { type: String as PropType<'end' | 'start'>, default: 'end' },
  /** Put the buttons behind one main button that opens and closes them. */
  group: { type: Boolean, default: false },
  /** The name of the main button. Falls back to the string `ispa.float-button.label`. */
  label: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'select', index: number, item: FloatButtonItem): void }>()

const config = useIspaConfig()
const id = useId()
const root = ref<HTMLElement | null>(null)
const main = ref<HTMLElement | null>(null)
const open = ref(false)
const side = computed(() => (props.position === 'start' ? 'start' : 'end'))
const name = computed(() =>
  props.group && open.value ? config.t('ispa.float-button.close', 'Close') : props.label || config.t('ispa.float-button.label', 'Contact'),
)

const TONES = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  neutral: 'bg-surface text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover',
  success: 'bg-success text-on-primary hover:opacity-90',
}
const tone = (item: FloatButtonItem) => TONES[item.tone ?? 'neutral'] ?? TONES.neutral
// A link that would run a script is dropped; the item then acts as a button.
const list = computed(() => props.items.filter((item) => item && typeof item === 'object').map((item) => ({ item, href: safeHref(item.href) })))
const hidden = computed(() => props.group && !open.value)
// A closed stack is also `inert`, so its buttons are not tab stops and are not read out.
const lock = computed<Record<string, string>>(() => {
  const attrs: Record<string, string> = {}
  if (hidden.value) attrs.inert = ''
  return attrs
})

function close(returnFocus = false) {
  if (!open.value) return
  open.value = false
  if (returnFocus) main.value?.focus()
}
function choose(index: number, item: FloatButtonItem, href: string | undefined) {
  if (!href) emit('select', index, item)
  if (props.group) close(true)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    close(true)
  }
}
const onPress = (event: Event) => {
  if (open.value && !root.value?.contains(event.target as Node)) close()
}

let stop: (() => void) | null = null
onMounted(() => {
  if (root.value) stop = watchFloatOffset(root.value, side.value)
  document.addEventListener('pointerdown', onPress)
})
onBeforeUnmount(() => {
  stop?.()
  document.removeEventListener('pointerdown', onPress)
})

const button = 'group/item relative grid size-12 place-items-center rounded-full shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
</script>

<template>
  <div
    ref="root"
    class="i-float-button group/float fixed bottom-[calc(1rem+env(safe-area-inset-bottom)+var(--ispa-banner-bottom,0px)+var(--ispa-action-bar-offset,0px)+var(--ispa-network-offset,0px))] z-(--z-float) flex flex-col-reverse items-center gap-3"
    :class="side === 'start' ? 'start-4' : 'end-4'"
    :data-state="open ? 'open' : 'closed'"
    @keydown="onKeydown"
  >
    <button
      v-if="group"
      ref="main"
      type="button"
      :class="[button, TONES.primary]"
      :aria-label="name"
      :aria-expanded="open"
      :aria-controls="id"
      data-part="trigger"
      @click="open = !open"
    >
      <svg v-if="!open" class="size-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 2H4a2 2 0 00-2 2v18l4-4h14a2 2 0 002-2V4a2 2 0 00-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z" /></svg>
      <svg v-else class="size-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" /></svg>
    </button>
    <ul :id="id" class="flex flex-col-reverse items-center gap-3" v-bind="lock" data-part="list">
      <li
        v-for="({ item, href }, index) in list"
        :key="index"
        class="transition-[opacity,translate] duration-150 ease-standard group-data-[state=open]/float:[transition-delay:calc(var(--i)*30ms)] data-[hidden=true]:pointer-events-none data-[hidden=true]:translate-y-2 data-[hidden=true]:opacity-0"
        :style="{ '--i': index }"
        :data-hidden="hidden"
      >
        <component
          :is="href ? 'a' : 'button'"
          :class="[button, tone(item)]"
          :href="href"
          :type="href ? undefined : 'button'"
          :aria-label="item.label"
          :title="item.label"
          data-part="item"
          @click="choose(index, item, href)"
        >
          <IIcon :icon="item.icon" :path="item.path" :size="24" />
          <!-- An opened group has room to say what each button does; a touch screen never shows `title`. -->
          <span
            v-if="group"
            class="absolute top-1/2 -translate-y-1/2 rounded-md bg-surface px-2 py-1 text-sm font-medium whitespace-nowrap text-ink shadow-md inset-ring inset-ring-border"
            :class="side === 'start' ? 'start-full ms-3' : 'end-full me-3'"
            aria-hidden="true"
            data-part="label"
          >{{ item.label }}</span>
        </component>
      </li>
    </ul>
  </div>
</template>
