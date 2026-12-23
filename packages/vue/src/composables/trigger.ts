import { Fragment, getCurrentInstance, h, nextTick, onBeforeUnmount, onMounted, onUpdated, type FunctionalComponent, type VNode } from 'vue'

type Options = {
  /**
   * Put a disabled control in a focusable `span` (`data-part="trigger"`). A disabled control gets no pointer or
   * focus events, so the span takes them: the reason it is disabled can then be read on hover and with the keyboard.
   */
  wrapDisabled?: boolean
}

/** The element vnodes a slot rendered, with the fragments around them opened up. */
function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => (node.type === Fragment && Array.isArray(node.children) ? flatten(node.children as VNode[]) : [node]))
}
const isOn = (value: unknown) => value === true || value === ''

/**
 * The element a wrapper component (tooltip, popconfirm) acts on: the first element its default slot rendered.
 *
 * Such a component renders `<TriggerSlot><slot /></TriggerSlot>` and a teleported panel as a fragment, with no
 * element of its own, so the wrapped element keeps its place in the layout. `onChange` runs when that element
 * appears, is replaced or goes away; attach and remove listeners there. The lookup stays inside the component's
 * own fragment. `trigger()` gives the current element.
 */
export function useTriggerElement(onChange: (el: HTMLElement | null, previous: HTMLElement | null) => void, options: Options = {}) {
  const instance = getCurrentInstance()
  let current: HTMLElement | null = null
  let unmounted = false
  // Whether the control was in the span at the last render, and whether it held the focus when that changed.
  let wrapped: boolean | null = null
  let refocus = false

  function resolve() {
    if (unmounted) return
    const tree = instance?.subTree
    const end = (tree as { anchor?: Node | null } | undefined)?.anchor ?? null
    let node: Node | null = (tree?.el as Node | null) ?? null
    let found: HTMLElement | null = null
    while (node && node !== end) {
      if (node instanceof HTMLElement) {
        found = node
        break
      }
      node = node.nextSibling
    }
    if (found === current) return
    const previous = current
    current = found
    onChange(found, previous)
    // Going into the span or out of it renders the control again, which drops the focus: give it to what took the place.
    if (refocus && found && document.activeElement === document.body) found.focus({ preventScroll: true })
    refocus = false
  }

  // The slot content can change without this component rendering again (a v-if inside the slot), so the lookup
  // also runs after every render of the slot itself.
  const TriggerSlot: FunctionalComponent = (_, context) => {
    void nextTick(resolve)
    const nodes = (context.slots.default?.() ?? []) as VNode[]
    if (!options.wrapDisabled) return nodes
    const first = flatten(nodes).find((node) => typeof node.type !== 'symbol')
    const disabled = first?.props && (isOn(first.props.disabled) || isOn(first.props.loading))
    if (wrapped !== null && wrapped !== !!disabled) refocus = !!current?.contains(document.activeElement)
    wrapped = !!disabled
    return disabled ? h('span', { class: 'inline-flex cursor-not-allowed', tabindex: 0, 'data-part': 'trigger' }, nodes) : nodes
  }

  onMounted(resolve)
  onUpdated(resolve)
  onBeforeUnmount(() => {
    unmounted = true
    const previous = current
    current = null
    if (previous) onChange(null, previous)
  })
  return { trigger: () => current, TriggerSlot }
}
