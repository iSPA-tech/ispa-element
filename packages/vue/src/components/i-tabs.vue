<!--
  What it does: Switch between panels of content that share one place on the page, with a bar of tabs on top.
  How to use it: props modelValue, size, type, autoplay, interval; slots default; events update:modelValue, change.
  Footprint: fluid, height bar 12px above and below the label (16px large, 8px xs), 32px between tabs, 1px bar line, 2px ink under the chosen tab, 16px under the bar.
  Needs: tab-panel.
  Docs: https://element.ispa.tech/components/tabs
-->
<script lang="ts">
import { createRotator, moveIndicator, panelIndexOf, prefersReducedMotion, rovingKeys, scrollChipIntoStrip, STRIP_FADE, watchStripFade, type IndicatorBox, type Rotator } from '@ispa-tech/element-core'
import { defineComponent, h, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { useExpressiveMotion } from '../composables/expressive'
import { isOn, readPanels } from '../containers-panels'
import ITabPanel from './i-tab-panel.vue'

type Key = string | number

// Literal class names so the Tailwind scanner finds them. A tab is 12px above and below the label
// (16px large, 8px small) with 32px between tabs.
const SIZES: Record<string, string> = { xs: 'py-2 text-sm', base: 'py-3 text-sm', lg: 'py-4 text-base' }
const TAB = 'relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap transition-colors duration-fast ease-standard motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus'
const LINE_TAB = 'border-0 bg-transparent after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent'
const LINE_TONE = 'text-ink hover:text-primary-ink aria-selected:text-primary-ink aria-selected:after:bg-primary-mark forced-colors:aria-selected:after:bg-[Highlight]'
// With the expressive layer on, the sliding indicator draws the line under the chosen tab instead of the tab itself.
const LINE_TONE_SLIDING = 'text-ink hover:text-primary-ink aria-selected:text-primary-ink'
const INDICATOR = 'pointer-events-none absolute bottom-0 left-0 h-0.5 w-(--w) origin-left translate-x-(--x) scale-x-(--sx) bg-primary-mark data-ready:transition-[translate,scale] duration-base ease-selection forced-colors:bg-[Highlight]'
const CARD_TAB = 'rounded-t-lg border border-border bg-surface-sunken px-4 py-2 text-sm text-ink hover:text-primary-ink aria-selected:border-b-surface aria-selected:bg-surface aria-selected:text-primary-ink forced-colors:aria-selected:forced-color-adjust-none forced-colors:aria-selected:border-[Highlight] forced-colors:aria-selected:bg-[Highlight] forced-colors:aria-selected:text-[HighlightText] forced-colors:aria-selected:focus-visible:outline-[HighlightText]'
// Autoplay: the timer bar sits on the 2px line under the chosen tab; the button is outside the tab bar, which holds only tabs.
const TIMER = 'pointer-events-none absolute bottom-0 left-0 h-0.5 w-full origin-left animate-tab-timer bg-primary-ink'
const PLAY_BUTTON = 'grid size-8 shrink-0 place-items-center rounded-full text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const PLAY_PATH = 'M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z'
const PAUSE_PATH = 'M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z'
const OFF = 'cursor-not-allowed text-ink-faint hover:text-ink-faint forced-colors:text-[GrayText]'

export default defineComponent({
  name: 'ITabs',
  // The page's class and style go on the root; the accessible name goes on the tab bar, which is the tablist.
  inheritAttrs: false,
  props: {
    /** Key of the chosen panel. Without it the tabs keep their own choice. */
    modelValue: { type: [String, Number] as PropType<Key | undefined>, default: undefined },
    /** The small, middle and large sizes of 0.x. */
    size: { type: String, default: 'base' },
    type: { type: String, default: 'line' },
    /** Choose the next tab by itself. Off by default; a pause button is then always shown, and it never starts under reduced motion. */
    autoplay: { type: Boolean, default: false },
    /** Milliseconds each tab stays chosen under autoplay. */
    interval: { type: Number, default: 6000 },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit, attrs }) {
    const uid = useId()
    const config = useIspaConfig()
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
    let indicator: HTMLElement | null = null
    // Where the indicator was last put: the start of the next move.
    let last: IndicatorBox | null = null
    let frame = 0
    const setIndicator = (el: unknown) => {
      // A new element (the bar was drawn again) starts over, without a transition.
      if (el !== indicator) last = null
      indicator = el as HTMLElement | null
    }
    let activePosition = -1
    function place() {
      const tab = sliding.value && activePosition >= 0 ? list?.querySelectorAll<HTMLElement>('[role="tab"]')[activePosition] : null
      if (!tab || !indicator) return
      const next = { offset: tab.offsetLeft, size: tab.offsetWidth }
      if (last && next.offset === last.offset && next.size === last.size) return
      // The line has the tab's real width; the scale only plays the change.
      moveIndicator(indicator, last, next, { offset: '--x', size: '--w', scale: '--sx' })
      // The first placement has no transition; later moves do.
      if (!last) {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => indicator?.setAttribute('data-ready', ''))
      }
      last = next
    }
    // A bar wider than its place fades at the cut side, and a tab chosen from outside is brought into view. Only a
    // change of the choice scrolls, so the person's own scrolling is left alone.
    let fade: ReturnType<typeof watchStripFade> | null = null
    let faded: HTMLElement | null = null
    let revealed = -1
    function reveal() {
      if (list !== faded) {
        fade?.stop()
        faded = list
        revealed = -1
        fade = list ? watchStripFade(list) : null
      }
      fade?.update()
      if (activePosition === revealed || !list) return
      const tab = list.querySelectorAll<HTMLElement>('[role="tab"]')[activePosition]
      if (!tab) return
      revealed = activePosition
      scrollChipIntoStrip(list, tab, 'auto')
    }
    onMounted(() => (place(), reveal()))
    onUpdated(() => (place(), reveal()))
    onBeforeUnmount(() => {
      cancelAnimationFrame(frame)
      fade?.stop()
    })

    const text = (key: Key) => String(key)

    // Autoplay. `canPlay` is decided after mount (and never under reduced motion), so the first render is the plain tabs.
    const canPlay = ref(false)
    // `stopped`: a click or key on the tab bar ended it; `manual`: the person paused it. Both show "Play" and only the button undoes them.
    const stopped = ref(false)
    const manual = ref(false)
    // False while it waits for the pointer or the focus to leave the panel, or while the page is in the background.
    const running = ref(false)
    // Bumped at every new count, so the timer bar is a new element and its animation starts again.
    const cycle = ref(0)
    let hovering = false
    let focused = false
    let rotator: Rotator | null = null
    // The panels as the last render saw them, for the rotator (which lives outside the render).
    let snapshot: { keys: Key[]; active: string } = { keys: [], active: '' }
    const userPaused = () => stopped.value || manual.value
    const halt = () => {
      rotator?.stop()
      rotator = null
      running.value = false
    }
    function begin() {
      halt()
      if (!canPlay.value || userPaused() || hovering || focused) return
      const at = snapshot.keys.findIndex((key) => text(key) === snapshot.active)
      // The rotator steps from its first word, so the chosen tab goes first.
      const words = at > 0 ? [...snapshot.keys.slice(at), ...snapshot.keys.slice(0, at)] : snapshot.keys
      rotator = createRotator(words.map(text), {
        interval: Math.max(500, props.interval),
        onChange: (index) => {
          const key = words[index]!
          cycle.value++
          if (props.modelValue === undefined) own.value = key
          emit('update:modelValue', key)
          emit('change', key)
        },
      })
      rotator.start()
      running.value = rotator.running && !document.hidden
      cycle.value++
    }
    function configure() {
      canPlay.value = props.autoplay && !prefersReducedMotion()
      begin()
    }
    function stopForGood() {
      if (!props.autoplay || stopped.value) return
      stopped.value = true
      halt()
    }
    function toggle() {
      if (userPaused()) {
        stopped.value = false
        manual.value = false
        begin()
      } else {
        manual.value = true
        halt()
      }
    }
    const onVisibility = () => {
      if (!rotator?.running) return
      running.value = !document.hidden
      // The rotator counts a full interval again when the page comes back, and so does the bar.
      if (!document.hidden) cycle.value++
    }
    onMounted(() => {
      document.addEventListener('visibilitychange', onVisibility)
      configure()
    })
    watch(() => [props.autoplay, props.interval], configure)
    onBeforeUnmount(() => {
      document.removeEventListener('visibilitychange', onVisibility)
      halt()
    })

    function choose(key: Key, disabled: boolean, active: string) {
      if (disabled || text(key) === active) return
      if (props.modelValue === undefined) own.value = key
      emit('update:modelValue', key)
      emit('change', key)
      focusKey.value = null
    }

    // A field inside an inactive tab raises `ispa:reveal` (the form's error summary does); that tab is chosen.
    let rootEl: HTMLElement | null = null
    const setRoot = (el: unknown) => {
      rootEl = el as HTMLElement | null
    }
    let current: Array<{ key: Key; disabled: boolean }> = []
    function onReveal(event: Event) {
      const panel = rootEl ? current[panelIndexOf(rootEl, event.target, '[data-part="panel"]')] : undefined
      if (!panel) return
      stopForGood()
      choose(panel.key, panel.disabled, snapshot.active)
    }

    return () => {
      const panels = readPanels(slots.default?.(), (type) => type === ITabPanel).map((panel) => ({
        ...panel,
        id: '',
        disabled: isOn(panel.props.disabled),
      }))
      panels.forEach((panel, index) => (panel.id = `${uid}-${index}`))
      current = panels
      const wanted = props.modelValue !== undefined ? props.modelValue : own.value
      const first = panels.findIndex((p) => !p.disabled)
      // A key that matches no panel (it was removed, or came from an old link) shows the first enabled one.
      const match = wanted !== undefined ? panels.findIndex((p) => text(p.key) === text(wanted)) : -1
      const activeIndex = match >= 0 ? match : first
      const active = activeIndex >= 0 ? text(panels[activeIndex]!.key) : ''
      activePosition = activeIndex
      snapshot = { keys: panels.filter((p) => !p.disabled).map((p) => p.key), active }
      const playing = canPlay.value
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
            onClick: () => {
              stopForGood()
              choose(panel.key, panel.disabled, active)
            },
            onKeydown: (event: KeyboardEvent) => onKeydown(event, index),
          },
          playing && running.value && selected
            ? [label, h('span', { key: `timer-${cycle.value}`, class: TIMER, style: { '--tab-interval': `${props.interval}ms` }, 'aria-hidden': 'true', 'data-part': 'timer' })]
            : [label],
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
          class: [playing ? 'relative flex min-w-0 flex-1 overflow-x-auto' : 'relative mb-4 flex overflow-x-auto border-b border-border', card ? 'gap-0.5' : 'gap-8', STRIP_FADE],
          'data-part': 'tablist',
          onKeydown: playing ? stopForGood : undefined,
          onFocusout: (event: FocusEvent) => {
            if (!list?.contains(event.relatedTarget as Node | null)) focusKey.value = null
          },
        },
        slide
          ? [
              ...tabs,
              h('span', {
                ref: setIndicator,
                class: INDICATOR,
                'aria-hidden': 'true',
                'data-part': 'indicator',
              }),
            ]
          : tabs,
      )
      // With autoplay the bar line moves to a row that also holds the pause button.
      const paused = userPaused()
      const bar = playing
        ? h('div', { class: 'mb-4 flex items-center gap-2 border-b border-border' }, [
            tablist,
            h(
              'button',
              {
                type: 'button',
                class: PLAY_BUTTON,
                'aria-pressed': paused ? 'true' : 'false',
                'aria-label': paused ? config.t('ispa.tabs.play', 'Play') : config.t('ispa.tabs.pause', 'Pause'),
                'data-part': 'autoplay',
                onClick: toggle,
              },
              [h('svg', { class: 'size-4', viewBox: '0 0 20 20', fill: 'currentColor', 'aria-hidden': 'true' }, [h('path', { d: paused ? PLAY_PATH : PAUSE_PATH })])],
            ),
          ])
        : tablist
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
            // While the pointer is over a panel or the focus is inside it, autoplay waits.
            ...(playing
              ? {
                  onPointerenter: () => ((hovering = true), begin()),
                  onPointerleave: () => ((hovering = false), begin()),
                  onFocusin: () => ((focused = true), begin()),
                  onFocusout: (event: FocusEvent) => {
                    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) {
                      focused = false
                      begin()
                    }
                  },
                }
              : {}),
          },
          visited.has(text(panel.key)) ? panel.slots.default?.() : undefined,
        )
      })
      return h('div', { ...rest, class: ['i-tabs', rest.class], ref: setRoot, 'onIspa:reveal': onReveal }, [bar, body])
    }
  },
})
</script>
