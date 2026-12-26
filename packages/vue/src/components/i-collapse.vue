<!--
  What it does: Stack of panels whose headers open and close their content.
  How to use it: props modelValue, accordion, bordered, ghost, size; slots default; events update:modelValue, change.
  Footprint: fluid, height header padding 12px 16px (8px 12px xs, 16px 24px lg); content padding 16px (12px xs, 24px lg); 8px radius; arrow 12px, turns 90 degrees.
  Needs: collapse-panel.
  Docs: https://element.ispa.tech/components/collapse
-->
<script lang="ts">
import { collapseRecipe, panelIndexOf, recipeClasses, recipeValue } from '@ispa-tech/element-core'
import { computed, defineComponent, h, ref, useId, watch, type PropType } from 'vue'
import { isOn, readPanels } from '../containers-panels'
import ICollapsePanel from './i-collapse-panel.vue'

type Key = string | number
type Model = Key | Key[] | undefined

// Keys are compared as text and emitted as text.
const asList = (value: unknown): string[] => (Array.isArray(value) ? value : typeof value === 'string' || typeof value === 'number' ? [value] : []).map(String)

export default defineComponent({
  name: 'ICollapse',
  props: {
    /** Keys of the open panels: an array, or one key. With `accordion` the value is one key. */
    modelValue: { type: [Array, String, Number] as PropType<Model>, default: undefined },
    accordion: { type: Boolean, default: false },
    bordered: { type: Boolean, default: true },
    ghost: { type: Boolean, default: false },
    size: { type: String, default: 'base' },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit }) {
    const uid = useId()
    const open = ref<string[]>(asList(props.modelValue))
    watch(
      // Reads every key, so an array that the page changes in place (`push`) is followed too.
      () => asList(props.modelValue),
      (value) => {
        open.value = value
      },
    )
    // Panels that were opened once stay in the page, hidden, so a form inside keeps its state.
    const visited = new Set<string>()
    const opened = computed(() => (props.accordion ? open.value.slice(0, 1) : open.value))

    function toggle(key: string) {
      let next: string[]
      if (props.accordion) next = opened.value[0] === key ? [] : [key]
      else next = opened.value.includes(key) ? opened.value.filter((k) => k !== key) : [...opened.value, key]
      // Without v-model the collapse keeps its own state; with it the page decides, and the watcher follows it.
      if (props.modelValue === undefined) open.value = next
      const value = props.accordion ? next[0] : next
      emit('update:modelValue', value)
      emit('change', value)
    }

    // A field inside a closed panel raises `ispa:reveal` (the form's error summary does); the panel that holds it opens.
    let rootEl: HTMLElement | null = null
    let keys: string[] = []
    const setRoot = (el: unknown) => {
      rootEl = el as HTMLElement | null
    }
    function onReveal(event: Event) {
      const key = rootEl ? keys[panelIndexOf(rootEl, event.target, '[data-part="panel"]')] : undefined
      if (key !== undefined && !opened.value.includes(key)) toggle(key)
    }

    return () => {
      const panels = readPanels(slots.default?.(), (type) => type === ICollapsePanel)
      keys = panels.map((panel) => String(panel.key))
      const size = recipeValue(collapseRecipe, 'size', props.size)
      const look = props.ghost ? 'ghost' : props.bordered ? 'framed' : 'borderless'
      const classesOf = (isOpen: boolean) => recipeClasses(collapseRecipe, { look, size, padding: `${look}-${size}`, open: isOpen })
      const items = panels.map((panel, index) => {
        const key = String(panel.key)
        const id = `${uid}-${index}`
        const isOpen = opened.value.includes(key)
        if (isOpen) visited.add(key)
        const title = panel.slots.header ? panel.slots.header() : String(panel.props.header ?? '')
        const extra = panel.slots.extra?.()
        const { parts } = classesOf(isOpen)
        return h('div', { key: id, class: parts.panel || null, 'data-part': 'panel' }, [
          h(
            'div',
            {
              class: parts.header,
              'data-part': 'header',
              onClick: () => toggle(key),
            },
            [
              h(
                'button',
                {
                  type: 'button',
                  id: `${id}-header`,
                  class: parts.button,
                  'aria-expanded': isOpen ? 'true' : 'false',
                  'aria-controls': `${id}-content`,
                },
                [
                  h(
                    'svg',
                    {
                      class: parts.arrow,
                      viewBox: '0 0 20 20',
                      fill: 'none',
                      stroke: 'currentColor',
                      'stroke-width': 2,
                      'stroke-linecap': 'round',
                      'stroke-linejoin': 'round',
                      'aria-hidden': 'true',
                      'data-part': 'arrow',
                    },
                    [h('path', { d: 'M8 4l6 6-6 6' })],
                  ),
                  h('span', { class: parts['header-text'], 'data-part': 'header-text' }, [title]),
                ],
              ),
              // A click on a control in the header's end must not also open or close the panel.
              extra ? h('div', { class: parts.extra, 'data-part': 'extra', onClick: (event: Event) => event.stopPropagation() }, extra) : null,
            ],
          ),
          h(
            'div',
            {
              id: `${id}-content`,
              role: 'region',
              'aria-labelledby': `${id}-header`,
              hidden: !isOpen,
              class: parts['content-wrap'],
              'data-part': 'content-wrap',
            },
            visited.has(key) || isOn(panel.props.forceRender ?? panel.props['force-render']) ? [h('div', { class: parts.content, 'data-part': 'content' }, panel.slots.default?.())] : undefined,
          ),
        ])
      })
      return h(
        'div',
        {
          class: ['i-collapse', classesOf(false).root],
          'data-part': 'root',
          ref: setRoot,
          'onIspa:reveal': onReveal,
        },
        items,
      )
    }
  },
})
</script>
