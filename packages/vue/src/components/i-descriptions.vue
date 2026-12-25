<!--
  What it does: Read-only list of labels and values, laid out in a grid of columns.
  How to use it: props column, bordered, size; slots default; events none.
  Footprint: fluid, height bordered cell padding 16px 24px (12px 24px middle, 8px 16px small); plain item gap 16px (12px, 8px); 14px text; 8px radius.
  Needs: descriptions-item.
  Docs: https://element.ispa.tech/components/descriptions
-->
<script lang="ts">
import { descriptionsRecipe, descriptionRows, recipeClasses } from '@ispa-tech/element-core'
import { computed, defineComponent, h, type PropType, type VNodeChild } from 'vue'
import { SCREEN_ORDER, useScreens, type Screen } from '../containers-breakpoint'
import { readPanels, type PanelNode } from '../containers-panels'
import IDescriptionsItem from './i-descriptions-item.vue'

type Column = number | Partial<Record<Screen, number>>

// The default: three columns, two under 768px, one under 576px.
const DEFAULT_COLUMN: Record<Screen, number> = { xxl: 3, xl: 3, lg: 3, md: 3, sm: 2, xs: 1 }

export default defineComponent({
  name: 'IDescriptions',
  props: {
    /** A number, or a number for each screen width: `{ xs: 1, sm: 2, md: 3 }`. */
    column: { type: [Number, Object] as PropType<Column>, default: () => ({ ...DEFAULT_COLUMN }) },
    bordered: { type: Boolean, default: false },
    /** The 0.x names. */
    size: { type: String, default: 'default' },
  },
  setup(props, { slots }) {
    const screens = useScreens()
    const columns = computed(() => {
      if (typeof props.column === 'number') return Math.max(1, Math.trunc(props.column) || 1)
      for (const name of SCREEN_ORDER) {
        const value = (props.column as Partial<Record<Screen, number>>)[name]
        if (screens.value[name] && value !== undefined) return value || DEFAULT_COLUMN[name]
      }
      return 3
    })

    return () => {
      const items = readPanels(slots.default?.(), (type) => type === IDescriptionsItem)
      const rows = descriptionRows(items, columns.value, (node) => Number(node.props.span))
      const { root, parts } = recipeClasses(descriptionsRecipe, { size: props.size, frame: props.bordered ? 'bordered' : 'plain' })
      const labelOf = (node: PanelNode): VNodeChild => (node.slots.label ? node.slots.label() : node.props.label === undefined || node.props.label === '' ? null : String(node.props.label))
      const contentOf = (node: PanelNode) => node.slots.default?.() ?? []

      const body = rows.map((row, r) =>
        h(
          'tr',
          { key: r, class: parts.row },
          row.flatMap(({ item: node, span }) => {
            const label = labelOf(node)
            if (props.bordered) {
              return [
                h('th', { scope: 'row', class: parts.head, 'data-part': 'label' }, [label]),
                h('td', { colspan: span * 2 - 1, class: parts.cell, 'data-part': 'content' }, contentOf(node)),
              ]
            }
            return [
              h('td', { colspan: span, class: parts.item }, [
                h('div', { class: parts.pair }, [
                  label !== null ? h('span', { class: parts.label, 'data-part': 'label' }, [label]) : null,
                  h('span', { class: parts.value, 'data-part': 'content' }, contentOf(node)),
                ]),
              ]),
            ]
          }),
        ),
      )
      return h(
        'div',
        { class: ['i-descriptions', root] },
        [h('table', { class: parts.table }, [h('tbody', body)])],
      )
    }
  },
})
</script>
