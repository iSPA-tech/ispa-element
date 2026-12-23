<!--
  What it does: Read-only list of labels and values, laid out in a grid of columns.
  How to use it: props column, bordered, size; slots default; events none.
  Footprint: fluid, height bordered cell padding 16px 24px (12px 24px middle, 8px 16px small); plain item gap 16px (12px, 8px); 14px text; 8px radius.
  Needs: descriptions-item.
  Docs: https://element.ispa.io/components/descriptions
-->
<script lang="ts">
import { computed, defineComponent, h, type PropType, type VNodeChild } from 'vue'
import { SCREEN_ORDER, useScreens, type Screen } from '../containers-breakpoint'
import { readPanels, type PanelNode } from '../containers-panels'
import IDescriptionsItem from './i-descriptions-item.vue'

type Column = number | Partial<Record<Screen, number>>

// The default: three columns, two under 768px, one under 576px.
const DEFAULT_COLUMN: Record<Screen, number> = { xxl: 3, xl: 3, lg: 3, md: 3, sm: 2, xs: 1 }

// Literal class names so the Tailwind scanner finds them. A bordered cell is 16px by 24px (middle 12px
// by 24px, small 8px by 16px); a plain item has 16px (12px, 8px) under it.
const CELL: Record<string, string> = { default: 'px-6 py-4', middle: 'px-6 py-3', small: 'px-4 py-2' }
const GAP: Record<string, string> = { default: 'pb-4', middle: 'pb-3', small: 'pb-2' }

type Item = { node: PanelNode; span: number }

/** The rows of the table: an item that does not fit starts a new row, the last item of a row fills it. */
function toRows(nodes: PanelNode[], column: number): Item[][] {
  const rows: Item[][] = []
  let row: Item[] = []
  let rest = column
  const fill = (node: PanelNode, span: number | undefined): Item => ({ node, span: span === undefined || span > rest ? rest : span })
  nodes.forEach((node, index) => {
    // A span of 1 is the default, so it counts as not set: the last item still fills its row.
    const given = Number(node.props.span)
    const raw = given > 1 ? given : undefined
    const merged = raw || 1
    if (index === nodes.length - 1) {
      row.push(fill(node, raw))
      rows.push(row)
    } else if (merged < rest) {
      rest -= merged
      row.push({ node, span: merged })
    } else {
      row.push(fill(node, merged))
      rows.push(row)
      row = []
      rest = column
    }
  })
  return rows
}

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
      const rows = toRows(items, columns.value)
      const cell = CELL[props.size] ?? CELL.default!
      const gap = GAP[props.size] ?? GAP.default!
      const labelOf = (node: PanelNode): VNodeChild => (node.slots.label ? node.slots.label() : node.props.label === undefined || node.props.label === '' ? null : String(node.props.label))
      const contentOf = (node: PanelNode) => node.slots.default?.() ?? []

      const body = rows.map((row, r) =>
        h(
          'tr',
          { key: r, class: props.bordered ? 'border-b border-border last:border-b-0' : null },
          row.flatMap(({ node, span }) => {
            const label = labelOf(node)
            if (props.bordered) {
              return [
                h('th', { scope: 'row', class: ['border-e border-border bg-surface-sunken text-start font-normal text-ink', cell], 'data-part': 'label' }, [label]),
                h('td', { colspan: span * 2 - 1, class: ['border-e border-border break-words last:border-e-0', cell], 'data-part': 'content' }, contentOf(node)),
              ]
            }
            return [
              h('td', { colspan: span, class: ['align-top', gap] }, [
                h('div', { class: 'flex' }, [
                  label !== null ? h('span', { class: "shrink-0 text-ink after:relative after:ms-0.5 after:me-2 after:content-[':']", 'data-part': 'label' }, [label]) : null,
                  h('span', { class: 'min-w-0 flex-1 break-words', 'data-part': 'content' }, contentOf(node)),
                ]),
              ]),
            ]
          }),
        ),
      )
      return h(
        'div',
        { class: ['i-descriptions overflow-x-auto text-sm text-ink', props.bordered ? 'rounded-lg border border-border' : null] },
        [h('table', { class: props.bordered ? 'w-full border-collapse' : 'w-full table-fixed' }, [h('tbody', body)])],
      )
    }
  },
})
</script>
