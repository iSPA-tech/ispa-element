<!--
  What it does: Expandable list of nested nodes, with selection, optional checkboxes, connecting lines and children that load when a node opens.
  Docs: https://element.ispa.tech/components/tree
-->
<script module lang="ts">
  import type { Snippet } from 'svelte'

  export interface ITreeItem {
    key: string
    title?: string | Snippet
    children?: ITreeItem[]
    disabled?: boolean
    /** The children load when the node opens. */
    lazy?: boolean
  }
</script>

<script lang="ts">
  // The tag draws the rows with `treeNodeRecipe`.
  import '../base.ts'
  import '@ispa-tech/element-css/tree.css'
  import '@ispa-tech/element-css/tree-node.css'
  import { bemClasses, buildTree, checkInfo, treeRecipe, unloadedKeys, type TreeParents } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave, keepInStep, restored, type Tag } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'onselect' | 'children'> {
    /** A change shows only with a new array: the tree is then drawn again. */
    items: ITreeItem[]
    /** The keys of the nodes that are open, chosen and ticked. */
    open?: string[]
    selected?: string[]
    checked?: string[]
    /** A box in each node. The boxes are sent with a form under `name`. */
    checkable?: boolean
    name?: string
    /** Lines that connect the levels. */
    lines?: boolean
    /** A node takes the whole row. */
    block?: boolean
    onexpand?: (keys: string[]) => void
    onselect?: (keys: string[]) => void
    oncheck?: (keys: string[]) => void
    /** A lazy node without children opened. The page gives new `items`. The node closes again when the promise is rejected. */
    loadData?: (node: ITreeItem) => unknown
    /** The parent of each ticked key whose node is not loaded: with it, such a key goes when the parent is unticked. */
    parentKeys?: TreeParents
    /** Shown while there are no nodes; "No data" when left out. */
    empty?: string | Snippet
  }
  let {
    items, open = $bindable([]), selected = $bindable([]), checked = $bindable([]), checkable = false, name, lines, block, onexpand, onselect, oncheck, loadData, parentKeys, empty, class: className, ...rest
  }: Props = $props()
  const { root, parts } = bemClasses(treeRecipe)
  const text = getTexts()
  let tag = $state<Tag>()
  behave()
  const seen = keepInStep(() => tag, () => JSON.stringify([open, selected, checked]))

  const find = (list: ITreeItem[], key: string): ITreeItem | undefined => {
    for (const item of list) {
      const found = item.key === key ? item : find(item.children ?? [], key)
      if (found) return found
    }
  }
  /** Ticked keys whose node is not loaded yet: they stay in the list, and a form sends them. */
  const later = $derived(checkable ? checked.filter((key) => !find(items, key)) : [])
  /** The node that each of them stands under, as far as `parentKeys` says. */
  const places = $derived(unloadedKeys(buildTree(items), later, parentKeys))
  const laterUnder = (parent?: string) => [...places].filter(([, node]) => node?.key === parent).map(([key]) => String(key))
  type Told = CustomEvent<{ key: string; item: HTMLElement }>
  const set = (list: string[], key: string, on: boolean) => (on ? [...list.filter((one) => one !== key), key] : list.filter((one) => one !== key))

  function onToggle(event: Told) {
    if (event.target !== tag) return
    open = set(open, event.detail.key, event.detail.item.hasAttribute('data-open'))
    seen()
    onexpand?.(open)
  }
  function onSelect(event: Told) {
    if (event.target !== tag) return
    selected = event.detail.item.hasAttribute('data-selected') ? [event.detail.key] : []
    seen()
    onselect?.(selected)
  }
  /** Take the boxes of the list over. False when they say what the page has. */
  function readBoxes() {
    if (!checkable) return false
    // The tag switches off those that went with their parent.
    const kept = new Set(Array.from(tag!.querySelectorAll<HTMLInputElement>('input[data-part="unloaded"]:enabled'), (input) => input.value))
    const next = [...later.filter((key) => kept.has(key)), ...Array.from(tag!.querySelectorAll<HTMLInputElement>('li input[type="checkbox"]:checked'), (box) => box.value)]
    if (next.join('\n') === checked.join('\n')) return false
    checked = next
    seen()
    return true
  }
  function onChange() {
    if (readBoxes()) oncheck?.(checked)
  }
  restored(() => tag, () => checked, (changed) => {
    // The tag ticks what stands under a ticked node by itself: that is no change.
    const { checked: shown } = checkInfo(buildTree(items), checked, parentKeys)
    if (tag && changed.some((box) => find(items, box.value) && box.checked !== shown.has(box.value))) readBoxes()
  })
  async function onLoad(event: Told) {
    if (event.target !== tag) return
    const node = find(items, event.detail.key)
    if (!node || !loadData) return
    try {
      await loadData(node)
    } catch {
      open = set(open, node.key, false)
      onexpand?.(open)
    }
    // A node that got nothing stops waiting. With new items the tree is new already.
    tag?.refresh?.()
  }
  const heard = { 'onispa:toggle': onToggle, 'onispa:select': onSelect, 'onispa:load': onLoad, onchange: onChange }
  const flag = (on: unknown) => (on ? '' : undefined)
</script>

{#snippet title(item: ITreeItem)}{#if typeof item.title === 'string'}{item.title}{:else}{@render item.title?.()}{/if}{/snippet}

{#snippet unloaded(keys: string[])}{#each keys as key (key)}<input type="hidden" data-part="unloaded" {name} value={key} />{/each}{/snippet}

{#snippet level(list: ITreeItem[])}
  <ul>
    {#each list as item (item.key)}
      <li data-key={item.key} data-open={flag(open.includes(item.key))} data-selected={flag(selected.includes(item.key))} data-disabled={flag(item.disabled && !checkable)} data-lazy={flag(item.lazy && !item.children?.length)}>
        {#if checkable}
          <label><input type="checkbox" {name} value={item.key} checked={checked.includes(item.key)} disabled={item.disabled} /> {@render title(item)}</label>
          {@render unloaded(laterUnder(item.key))}
        {:else}{@render title(item)}{/if}
        {#if item.children?.length}{@render level(item.children)}{/if}
      </li>
    {/each}
  </ul>
{/snippet}

{#if !items.length}
  {#if name}{@render unloaded(laterUnder())}{/if}
  <!-- A tree role without tree items is an error for a screen reader, so the text stands alone. -->
  <div {...rest} class={[parts.empty, className]} data-part="empty">{#if typeof empty === 'function'}{@render empty()}{:else}{empty ?? text('ispa.tree.empty', 'No data')}{/if}</div>
{:else}
  {#key items}
    <ispa-tree {...rest} class={[root, className]} lines={flag(lines)} block={flag(block)} bind:this={tag} {...heard}>{@render unloaded(laterUnder())}{@render level(items)}</ispa-tree>
  {/key}
{/if}
