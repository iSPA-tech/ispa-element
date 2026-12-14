<!--
  What it does: Switch between panels of content that share one place on the page, with a bar of tabs on top.
  How to use it: props modelValue, size, type; slots default; events update:modelValue, change.
  Footprint: fluid, height bar 12px above and below the label (16px large, 8px xs), 32px between tabs, 1px bar line, 2px ink under the chosen tab, 16px under the bar.
  Needs: tab-panel.
  Docs: https://element.ispa.io/components/tabs
-->
<script lang="ts">
import { rovingKeys } from '@ispa-tech/element-core'
import { defineComponent, h, nextTick, onMounted, onUpdated, ref, useId, type PropType } from 'vue'
import { useExpressiveMotion } from '../composables/expressive'
import { isOn, readPanels } from '../containers-panels'
import ITabPanel from './i-tab-panel.vue'

type Key = string | number

// Literal class names so the Tailwind scanner finds them. ant-design's tab is 12px above and below the label
// (16px large, 8px small) with 32px between tabs.
const SIZES: Record<string, string> = { xs: 'py-2 text-sm', base: 'py-3 text-sm', lg: 'py-4 text-base' }
const TAB = 'relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap transition-colors duration-fast ease-standard motion-reduce:transition-none'
const LINE_TAB = 'border-0 bg-transparent after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent'
const LINE_TONE = 'text-ink hover:text-primary-ink aria-selected:text-primary-ink aria-selected:after:bg-primary'
// With the expressive layer on, the sliding indicator draws the line under the chosen tab instead of the tab itself.
const LINE_TONE_SLIDING = 'text-ink hover:text-primary-ink aria-selected:text-primary-ink'
const INDICATOR = 'pointer-events-none absolute bottom-0 left-0 h-0.5 w-px origin-left translate-x-(--x) scale-x-(--sx) bg-primary duration-base ease-selection'
const CARD_TAB = 'rounded-t-lg border border-border bg-surface-sunken px-4 py-2 text-sm text-ink hover:text-primary-ink aria-selected:border-b-surface aria-selected:bg-surface aria-selected:text-primary-ink'
const OFF = 'cursor-not-allowed text-ink-faint hover:text-ink-faint'

export default defineComponent({
  name: 'ITabs',
  // The page's class and style go on the root; the accessible name goes on the tab bar, which is the tablist.
  inheritAttrs: false,
  props: {
    /** Key of the chosen panel. Without it the tabs keep their own choice. */
    modelValue: { type: [String, Number] as PropType<Key | undefined>, default: undefined },
    /** ant-design's small, middle and large. */
    size: { type: String, default: 'base' },
    type: { type: String, default: 'line' },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit, attrs }) {
    const uid = useId()
    const own = ref<Key | undefined>(undefined)
    // The tab that holds the focus after an arrow key; null when the focus is outside the bar.
    const focusKey = ref<string | null>(null)
    // Panels that were chosen once: they stay in the page, hidden, so a form or a chart keeps its state.
    const visited = new Set<string>()
    let list: HTMLElement | null = null
    const setList = (el: unknown) => {
      list = el as HTMLElement | null
    }

    // Expressive layer: a line indicator that slides to the chosen tab. Not rendered without the switch.
    const sliding = useExpressiveMotion(() => list)
    const marker = ref({ x: 0, width: 0 })
    const ready = ref(false)
    let activePosition = -1
    function place() {
      const tab = sliding.value && activePosition >= 0 ? list?.querySelectorAll<HTMLElement>('[role="tab"]')[activePosition] : null
      if (!tab) return
      const next = { x: tab.offsetLeft, width: tab.offsetWidth }
      if (next.x !== marker.value.x || next.width !== marker.value.width) marker.value = next
      // The first placement has no transition; later moves do.
      if (!ready.value) requestAnimationFrame(() => (ready.value = true))
    }
    onMounted(place)
    onUpdated(place)

    const text = (key: Key) => String(key)

    function choose(key: Key, disabled: boolean, active: string) {
      if (disabled || text(key) === active) return
      if (props.modelValue === undefined) own.value = key
      emit('update:modelValue', key)
      emit('change', key)
      focusKey.value = null
    }

    return () => {
      const panels = readPanels(slots.default?.(), (type) => type === ITabPanel).map((panel) => ({
        ...panel,
        id: '',
        disabled: isOn(panel.props.disabled),
      }))
      panels.forEach((panel, index) => (panel.id = `${uid}-${index}`))
      const wanted = props.modelValue !== undefined ? props.modelValue : own.value
      const first = panels.findIndex((p) => !p.disabled)
      const activeIndex = wanted !== undefined ? panels.findIndex((p) => text(p.key) === text(wanted)) : first
      const active = activeIndex >= 0 ? text(panels[activeIndex]!.key) : ''
      activePosition = activeIndex
      const slide = sliding.value && props.type !== 'card'
      if (active) visited.add(active)
      const focusIndex = focusKey.value === null ? -1 : panels.findIndex((p) => text(p.key) === focusKey.value)
      // One tab stop: the tab that holds the focus, else the chosen tab, else the first enabled one.
      const stop = focusIndex >= 0 ? focusIndex : activeIndex >= 0 && !panels[activeIndex]!.disabled ? activeIndex : first

      const onKeydown = (event: KeyboardEvent, index: number) => {
        const panel = panels[index]!
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          choose(panel.key, panel.disabled, active)
          return
        }
        let next = rovingKeys(event, index, panels.length)
        if (next === null) return
        event.preventDefault()
        // Disabled tabs are skipped in the direction of travel; Home looks forward and End looks back.
        const step = ['ArrowRight', 'ArrowDown', 'Home'].includes(event.key) ? 1 : -1
        for (let tries = 0; tries < panels.length && panels[next]?.disabled; tries++) next = (next + step + panels.length) % panels.length
        const target = panels[next]
        if (!target || target.disabled) return
        focusKey.value = text(target.key)
        void nextTick(() => list?.querySelectorAll<HTMLElement>('[role="tab"]')[next!]?.focus())
      }

      const card = props.type === 'card'
      const { 'aria-label': label, 'aria-labelledby': labelledby, ...rest } = attrs
      const tabs = panels.map((panel, index) => {
        const selected = text(panel.key) === active
        const label = panel.slots.tab ? panel.slots.tab() : String(panel.props.tab ?? '')
        return h(
          'button',
          {
            key: panel.id,
            type: 'button',
            role: 'tab',
            id: `${panel.id}-tab`,
            class: [TAB, card ? CARD_TAB : [LINE_TAB, slide ? LINE_TONE_SLIDING : LINE_TONE, SIZES[props.size] ?? SIZES.base], panel.disabled ? OFF : null],
            'aria-selected': selected ? 'true' : 'false',
            'aria-controls': `${panel.id}-panel`,
            'aria-disabled': panel.disabled ? 'true' : undefined,
            tabindex: index === stop && !panel.disabled ? 0 : -1,
            'data-part': 'tab',
            onClick: () => choose(panel.key, panel.disabled, active),
            onKeydown: (event: KeyboardEvent) => onKeydown(event, index),
          },
          [label],
        )
      })
      const tablist = h(
        'div',
        {
          ref: setList,
          role: 'tablist',
          'aria-orientation': 'horizontal',
          'aria-label': label,
          'aria-labelledby': labelledby,
          // `relative` is always on: the indicator is measured against the bar, and a frame without it would measure against a far ancestor.
          class: ['relative mb-4 flex overflow-x-auto border-b border-border', card ? 'gap-0.5' : 'gap-8'],
          'data-part': 'tablist',
          onFocusout: (event: FocusEvent) => {
            if (!list?.contains(event.relatedTarget as Node | null)) focusKey.value = null
          },
        },
        slide
          ? [
              ...tabs,
              h('span', {
                class: [INDICATOR, ready.value ? 'transition-[translate,scale]' : null],
                style: { '--x': `${marker.value.x}px`, '--sx': String(marker.value.width) },
                'aria-hidden': 'true',
                'data-part': 'indicator',
              }),
            ]
          : tabs,
      )
      const body = panels.map((panel) => {
        const shown = text(panel.key) === active
        return h(
          'div',
          {
            key: panel.id,
            role: 'tabpanel',
            id: `${panel.id}-panel`,
            'aria-labelledby': `${panel.id}-tab`,
            tabindex: shown ? 0 : -1,
            hidden: !shown,
            'data-part': 'panel',
          },
          visited.has(text(panel.key)) ? panel.slots.default?.() : undefined,
        )
      })
      return h('div', { ...rest, class: ['i-tabs', rest.class] }, [tablist, body])
    }
  },
})
</script>
