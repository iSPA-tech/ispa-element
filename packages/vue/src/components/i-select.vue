<!--
  What it does: Field that chooses one or several options from a list, with search, tags, option groups and long lists.
  How to use it: props modelValue, options, fieldNames, mode, placeholder, disabled, allowClear, showSearch, filterOption, optionFilterProp, optionsFor, loading, notFoundContent, maxTagCount, labelInValue, tokenSeparators, size, status; slots default, option, tagRender, notFoundContent; events update:modelValue, change, search, select, deselect, clear, dropdownVisibleChange, focus, blur.
  Footprint: fluid, min-width 120px; full width inside a form item (no minimum there), height 24px xs, 28px sm, 32px base, 36px md, 40px lg; multiple grows with its tags.
  Needs: select-option, select-opt-group.
  Docs: https://element.ispa.tech/components/select
-->
<script setup lang="ts">
import { GLASS, OPTION_STAGGER, PANEL_POP, STAGGER_LIMIT } from '../expressive-classes'
import { floatTarget } from '../overlays-float'
import { anchorTo, createListbox, isOldAnswer, sameValues, SELECT_MANY_PADDING, SELECT_PADDING, SELECT_TAG, SELECT_TAG_LINE, isImeKey, createComposition, plainText, readsSame, labelText } from '@ispa-tech/element-core'
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, useAttrs, useId, useSlots, watch, type FunctionalComponent, type PropType, type VNode } from 'vue'
import { useIspaConfig } from '../config'
import { CONTROL_HEIGHT, controlSize, FIELD_BOX, FIELD_DISABLED, FIELD_RADIUS, FIELD_TEXT, FIELD_TONE, fieldWidth, NATIVE_CONTROL_RESET } from '../control-size'
import { useFormField } from '../form-field'
import { CLOSE_ICON } from '../icons'
import { useHeldText } from '../pickers/use-held-text'
import { entriesFromData, entriesFromSlot, entryAvatar, entryDescription, initialsOf, isRichEntry, type FieldNames, type SelectEntry, type SelectValue } from '../select-options'
import ISelectOptGroup from './i-select-opt-group.vue'
import ISelectOption from './i-select-option.vue'
import { useOnPage } from '../composables/on-page'

const onPage = useOnPage()

// class and style go to the root; every other attribute goes to the input, which is the combobox.
defineOptions({ name: 'ISelect', inheritAttrs: false })

type Labeled = { value: SelectValue; label?: unknown }
type Model = SelectValue | Labeled | Array<SelectValue | Labeled> | null | undefined
type Filter = boolean | ((input: string, option: Record<string, unknown>) => boolean)

const props = defineProps({
  modelValue: { type: [String, Number, Boolean, Object, Array] as PropType<Model>, default: undefined },
  /** Values, `{ label, value, disabled }`, or groups `{ label, options }`. Without it, `i-select-option` children are the options. */
  options: { type: Array as PropType<unknown[] | null>, default: null },
  /** Other names for label, value, options, disabled and groupLabel in `options`. */
  fieldNames: { type: Object as PropType<FieldNames>, default: () => ({}) },
  /** Empty for one value, `multiple` for several, `tags` for several plus what the person types. */
  mode: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  allowClear: { type: Boolean, default: false },
  /** Type in the field to filter the options. */
  showSearch: { type: Boolean, default: false },
  /** `true` filters by `optionFilterProp`; a function decides per option; `false` leaves filtering to the `search` event. */
  filterOption: { type: [Boolean, Function] as PropType<Filter>, default: true },
  /** The option field the default filter reads. `children` is the text of an `i-select-option`. */
  optionFilterProp: { type: String, default: 'value' },
  /**
   * With `filterOption` false: the text that `options` answer. Set it together with them. While another text is typed, the options are shown as
   * disabled, so that nobody takes a result of the older search for one of the new.
   */
  optionsFor: { type: String as PropType<string | null>, default: null },
  loading: { type: Boolean, default: false },
  /** Text shown when there is no option. The string `ispa.select.empty` by default; the `notFoundContent` slot overrides it. */
  notFoundContent: { type: String as PropType<string | null>, default: '' },
  /** In multiple and tags mode: show this many tags and count the rest. */
  maxTagCount: { type: Number as PropType<number | null>, default: null },
  /** The value is `{ value, label }` (an array of them when multiple) instead of the bare value. */
  labelInValue: { type: Boolean, default: false },
  /** In tags mode: characters that end a tag while typing or pasting. */
  tokenSeparators: { type: Array as PropType<string[]>, default: () => [] },
  size: { type: String, default: 'base' },
  /** `error` or `warning`. Inside a form item, the item's state applies when this is empty. */
  status: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'change', 'search', 'select', 'deselect', 'clear', 'dropdownVisibleChange', 'focus', 'blur'])

const attrs = useAttrs()
const slots = useSlots()
const config = useIspaConfig()
const field = useFormField()
const id = useId()
// A disabled form disables the input natively, but the box around it is not a native control.
const off = computed(() => props.disabled || field.disabled())

const VIEWPORT = 256
/** Above this many options only the rows near the scroll position are in the document. */
const VIRTUAL_FROM = 200

const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const isOpen = ref(false)
const search = ref('')
const active = ref(-1)
const scrollTop = ref(0)
const focused = ref(false)

const multiple = computed(() => props.mode === 'multiple' || props.mode === 'tags')
const tags = computed(() => props.mode === 'tags')
const searchable = computed(() => props.showSearch || tags.value)
const size = computed(() => controlSize(props.size))
const state = computed(() => props.status || field.status())
const tone = computed(() => (off.value ? FIELD_TONE.default! : (FIELD_TONE[state.value] ?? FIELD_TONE.default!)))

// ---- options ---------------------------------------------------------------------------------------------------

const isOption = (type: unknown) => type === ISelectOption
const isGroup = (type: unknown) => type === ISelectOptGroup
/** Every option, from the prop or from the children. Reading the slot here tracks what it depends on. */
const entries = computed<SelectEntry[]>(() => (props.options ? entriesFromData(props.options, props.fieldNames) : entriesFromSlot(slots.default?.() ?? [], isOption, isGroup)))
/** Every row has the same height, which the long-list window counts on: 48px when any option has a second line or an avatar. */
const rich = computed(() => entries.value.some(isRichEntry))
const ROW = computed(() => (rich.value ? 48 : 32))
const byValue = computed(() => new Map(entries.value.map((entry) => [entry.value, entry])))

const unwrap = (item: SelectValue | Labeled): SelectValue => (item !== null && typeof item === 'object' ? item.value : item)
/** The chosen values, always as a list. */
const chosen = computed<SelectValue[]>(() => {
  const model = props.modelValue
  // An empty text is a value only when an option has it ("All"); otherwise it means nothing chosen.
  if (model === undefined || model === null || (model === '' && !byValue.value.has(''))) return []
  return (Array.isArray(model) ? model : [model]).map(unwrap)
})
/** The label a `{ value, label }` model carries, for a value the options do not have. */
const carried = computed(() => {
  const model = props.modelValue
  const map = new Map<SelectValue, string>()
  for (const item of Array.isArray(model) ? model : [model]) if (item !== null && typeof item === 'object' && item.label !== undefined) map.set(item.value, String(item.label))
  return map
})
/** The options of the chosen values as they were last listed: a search on a server brings a list without them, and the field keeps their labels. */
let known = new Map<SelectValue, SelectEntry>()
/** A choice adds to them: the page can refuse it and keep the old value. */
function remember(list: SelectEntry[], before: Iterable<[SelectValue, SelectEntry]> = []) {
  if (props.filterOption === false) known = new Map([...before, ...list.map((entry): [SelectValue, SelectEntry] => [entry.value, entry])])
}
const knownEntry = (value: SelectValue) => (carried.value.has(value) ? undefined : known.get(value))
/** The entry of a value: its option, or a stand-in that shows the value itself. */
const entryOf = (value: SelectValue): SelectEntry => byValue.value.get(value) ?? knownEntry(value) ?? { value, label: carried.value.get(value) ?? String(value), disabled: false, group: '', raw: { value, label: carried.value.get(value) ?? String(value) }, slot: null }
const selected = computed(() => chosen.value.map(entryOf))
watch([chosen, byValue], () => remember(chosen.value.flatMap((value) => byValue.value.get(value) ?? known.get(value) ?? [])), { immediate: true })

const matches = (entry: SelectEntry, text: string) => {
  if (typeof props.filterOption === 'function') return props.filterOption(text, entry.raw)
  const prop = props.optionFilterProp === 'children' ? 'label' : props.optionFilterProp
  const source = prop === 'label' ? entry.label : prop === 'value' ? entry.value : entry.raw[prop]
  const needle = plainText(text)
  if (plainText(source).includes(needle)) return true
  // An option with a second line or an avatar is also found by its label and by its description (a username).
  return isRichEntry(entry) && plainText(`${entry.label}\n${entryDescription(entry)}`).includes(needle)
}
/** Whether a typed text is the name of an option, also when one of them is written with its marks apart from the letters. */
const isNamed = (entry: SelectEntry, text: string) => readsSame(entry.label, text) || readsSame(entry.value, text)
/** The options in the list: filtered by the typed text, and in tags mode with that text offered first. */
const visible = computed<SelectEntry[]>(() => {
  const text = search.value.trim()
  let list = entries.value
  if (searchable.value && text && props.filterOption !== false) list = list.filter((entry) => matches(entry, text))
  if (tags.value && text && !entries.value.some((entry) => isNamed(entry, text))) {
    list = [{ value: text, label: text, disabled: false, group: '', raw: { value: text, label: text }, slot: null, created: true }, ...list]
  }
  return list
})

// ---- a search on a server --------------------------------------------------------------------------------------

/** The last text of a `search` event, and the options at that moment. */
const asked = ref('')
const askedWith = shallowRef<SelectEntry[] | null>(null)
const oldAnswer = computed(
  () =>
    props.filterOption === false &&
    isOldAnswer({ optionsFor: props.optionsFor, typed: search.value, asked: asked.value, loading: props.loading, before: askedWith.value?.map((entry) => entry.value), now: entries.value.map((entry) => entry.value) }),
)
// Once other options have come, the noted ones say nothing more: the page can list them again, as it does after a choice.
watch(entries, (now) => {
  if (askedWith.value && !sameValues(askedWith.value.map((entry) => entry.value), now.map((entry) => entry.value))) askedWith.value = null
})
/** In tags mode: what the person typed, as a new tag or as the option of that very name. It needs no answer. */
const isTyped = (entry: SelectEntry) => tags.value && (entry.created || isNamed(entry, search.value.trim()))
/** Not to be chosen: a disabled option, or one of an older search. */
const isOff = (entry: SelectEntry) => entry.disabled || (oldAnswer.value && !isTyped(entry))
/**
 * The first option to offer under typed text. As long as nothing came after the text, Enter must not take what was listed before it, also in a page that
 * tells nothing: only the arrows and the pointer choose there. With `optionsFor` the text alone decides, since the answer can be the same array.
 */
const firstMatch = () => {
  const waiting = props.filterOption === false && (props.optionsFor === null ? askedWith.value === entries.value : oldAnswer.value)
  return visible.value.findIndex((entry) => !isOff(entry) && (!waiting || isTyped(entry)))
}

type Row = { kind: 'group'; label: string; key: string } | { kind: 'option'; entry: SelectEntry; index: number; key: string }
/** The list as rows: a heading before the first option of each group. */
const rows = computed<Row[]>(() => {
  const out: Row[] = []
  let group = ''
  visible.value.forEach((entry, index) => {
    if (entry.group !== group) {
      group = entry.group
      if (group) out.push({ kind: 'group', label: group, key: `g:${group}:${index}` })
    }
    out.push({ kind: 'option', entry, index, key: `o:${String(entry.value)}` })
  })
  return out
})
const rowOfOption = computed(() => {
  const map = new Map<number, number>()
  rows.value.forEach((row, i) => row.kind === 'option' && map.set(row.index, i))
  return map
})

// ---- the list: active option and the rows in the document ------------------------------------------------------

const listbox = createListbox({
  count: () => visible.value.length,
  isDisabled: (index) => !visible.value[index] || isOff(visible.value[index]),
  label: (index) => visible.value[index]?.label ?? '',
  onSelect: (index) => choose(visible.value[index]!),
})
const stopListbox = listbox.subscribe((index) => {
  active.value = index
  void nextTick(reveal)
})
// The window is counted in rows (headings included), by a second controller that only does that arithmetic.
const rowBox = createListbox({ count: () => rows.value.length, onSelect: () => {} })
const virtual = computed(() => visible.value.length > VIRTUAL_FROM)
const slice = computed(() => (virtual.value ? rowBox.window(scrollTop.value, VIEWPORT, ROW.value) : { start: 0, end: rows.value.length, before: 0, after: 0 }))
const shown = computed(() => rows.value.slice(slice.value.start, slice.value.end))

/** Bring the active option into view. */
function reveal() {
  const el = panel.value
  if (!el || active.value < 0) return
  const row = rowOfOption.value.get(active.value)
  if (row === undefined) return
  const top = row * ROW.value
  const view = el.clientHeight || VIEWPORT
  if (top < el.scrollTop) el.scrollTop = top
  else if (top + ROW.value > el.scrollTop + view) el.scrollTop = top + ROW.value - view
  scrollTop.value = el.scrollTop
}

const optionId = (index: number) => `${id}-option-${index}`
const isChosen = (entry: SelectEntry) => chosen.value.includes(entry.value)

// ---- open and close --------------------------------------------------------------------------------------------

let stopAnchor: (() => void) | null = null
const onOutside = (event: Event) => {
  const target = event.target as Node
  if (root.value?.contains(target) || panel.value?.contains(target)) return
  leave(true)
}

function open() {
  if (isOpen.value || off.value) return
  isOpen.value = true
  emit('dropdownVisibleChange', true)
}
function close() {
  if (!isOpen.value) return
  isOpen.value = false
  emit('dropdownVisibleChange', false)
}
/** The person goes on elsewhere: a tag that was typed and not entered is taken. Closing alone, as Escape does, drops the text. */
function leave(pressed = false) {
  if (pressed && typedTag()) holdTags()
  takeText()
  close()
}

watch(isOpen, (now) => {
  if (now) {
    document.addEventListener('pointerdown', onOutside, true)
    // Start on the chosen option, so the list opens where the value is.
    // With text already typed (typing opened the list) it starts on the first match instead.
    const at = search.value.trim() ? firstMatch() : multiple.value ? -1 : visible.value.findIndex((entry) => isChosen(entry) && !isOff(entry))
    listbox.setActive(at)
    active.value = listbox.active
    scrollTop.value = virtual.value && at >= 0 ? Math.max(0, (rowOfOption.value.get(at) ?? 0) * ROW.value - VIEWPORT / 2) : 0
  } else {
    document.removeEventListener('pointerdown', onOutside, true)
    listbox.reset()
    setSearch('', false)
  }
})
// The list may be drawn after the opening (`notFoundContent` null and options that arrive later), so it is put beside
// the field when its element appears.
watch(
  panel,
  (el) => {
    stopAnchor?.()
    stopAnchor = null
    if (!el || !root.value) return
    el.style.minWidth = `${root.value.getBoundingClientRect().width}px`
    el.scrollTop = scrollTop.value
    stopAnchor = anchorTo(root.value, el, { placement: 'bottom-start', offset: 4 })
    reveal()
  },
  { flush: 'post' },
)
// The list changed under the active option. New text starts again at the first match; new data for the same text (a
// page that builds `options` on every render) keeps the active option while it is still there.
let listedFor = ''
watch([visible, entries, search, oldAnswer], ([now], [before]) => {
  const remote = props.filterOption === false
  // The other sources tell something only of a search on a server.
  if (!remote && now === before) return
  // For a server a space is no other text. A filter of our own has just listed its matches anew.
  const sameText = remote ? search.value.trim() === listedFor.trim() : search.value === listedFor
  listedFor = search.value
  if (!isOpen.value) return
  const old = before[active.value]
  const at = old && sameText ? now.findIndex((entry) => entry.value === old.value && !isOff(entry)) : -1
  if (at >= 0) return listbox.setActive(at)
  listbox.setActive(-1)
  if (search.value.trim() || old) listbox.setActive(firstMatch())
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutside, true)
  stopAnchor?.()
  stopListbox()
  composition.forget()
})

// ---- value -----------------------------------------------------------------------------------------------------

const pack = (entry: SelectEntry) => (props.labelInValue ? { value: entry.value, label: entry.label } : entry.value)
function commit(next: SelectEntry[] | SelectEntry | undefined) {
  remember(next === undefined ? [] : Array.isArray(next) ? next : [next], known)
  const value = next === undefined ? undefined : Array.isArray(next) ? next.map(pack) : pack(next)
  const option = next === undefined ? undefined : Array.isArray(next) ? next.map((entry) => entry.raw) : next.raw
  emit('update:modelValue', value)
  emit('change', value, option)
  field.onFieldChange()
}

function choose(entry: SelectEntry) {
  if (isOff(entry) || off.value) return
  if (!multiple.value) {
    emit('select', entry.value, entry.raw)
    if (!isChosen(entry)) commit(entry)
    close()
    return
  }
  if (isChosen(entry)) remove(entry)
  else {
    emit('select', entry.value, entry.raw)
    commit([...selected.value, entry])
  }
  setSearch('', false)
  input.value?.focus()
}
function remove(entry: SelectEntry) {
  emit('deselect', entry.value, entry.raw)
  commit(selected.value.filter((item) => item.value !== entry.value))
}
function clear() {
  emit('clear')
  commit(multiple.value ? [] : undefined)
  setSearch('', true)
  input.value?.focus()
}

// ---- typing ----------------------------------------------------------------------------------------------------

// While an input method composes, the text is shown and nothing found for the text before can be chosen, but the page is asked only at a pause: the
// text is not finished. This is how it was before.
const composition = createComposition()
let untold: { text: string; asked: string; askedWith: SelectEntry[] | null } | null = null
function setSearch(text: string, notify: boolean, holds = false) {
  const before = untold
  // A choice, or the list closes: nobody waits for this text any more.
  if (!notify) composition.forget()
  if (search.value === text && !(notify && before && !holds)) return
  const now = { text: search.value, asked: asked.value, askedWith: askedWith.value }
  search.value = text
  untold = notify && holds ? (before ?? now) : null
  if (untold && untold.text !== text) composition.paused(() => setSearch(text, true))
  else composition.forget()
  if (notify && !holds && before?.text === text) {
    // The composition was dropped. The text before it can have its answer by now, or still wait for it.
    asked.value = before.asked
    askedWith.value = before.askedWith
    if (props.filterOption === false) listbox.setActive(firstMatch())
  } else if (notify) {
    // The end of a composition compares with the text before it: what came in between was for that one.
    const told = !holds && before ? before : now
    const sameText = told.text.trim() === text.trim()
    // Before the event: a page can answer at once.
    asked.value = text
    askedWith.value = sameText ? told.askedWith : entries.value
    if (!sameText && props.filterOption === false) listbox.setActive(firstMatch())
    if (!holds) emit('search', text)
  } else if (props.filterOption === false) listedFor = text
}

/** In tags mode a separator ends a tag: "mango, lime," becomes two tags at once. */
function splitTokens(text: string): string | null {
  if (!tags.value || !props.tokenSeparators.length || !props.tokenSeparators.some((mark) => text.includes(mark))) return null
  const pattern = new RegExp(`[${props.tokenSeparators.map((mark) => mark.replace(/[-\\^\]]/g, '\\$&')).join('')}]`)
  const pieces = text.split(pattern)
  const rest = pieces.pop() ?? ''
  const added = pieces.map((piece) => piece.trim()).filter(Boolean)
  if (added.length) {
    const next = [...selected.value]
    for (const piece of added) {
      const entry = entries.value.find((item) => isNamed(item, piece)) ?? entryOf(piece)
      if (!next.some((item) => item.value === entry.value)) next.push(entry)
    }
    commit(next)
  }
  return rest.trim() ? rest : ''
}

const typedTag = () => (tags.value && !off.value ? search.value.trim() : '')
// A new tag can make the field higher and move what is under it. With the press that leaves the field the value changes at once, and the tag is drawn
// when the press has ended: a button would not be under the pointer any more and get no click.
const heldTags = shallowRef<SelectEntry[] | null>(null)
const RELEASES = ['pointerup', 'pointercancel', 'mouseup', 'dragend'] as const
const onRelease = () => void setTimeout(drawTags)
function holdTags() {
  heldTags.value = selected.value
  RELEASES.forEach((type) => document.addEventListener(type, onRelease, true))
}
function drawTags() {
  RELEASES.forEach((type) => document.removeEventListener(type, onRelease, true))
  heldTags.value = null
}
onBeforeUnmount(drawTags)
/** In tags mode: the typed text becomes a tag, as with Enter. One that is there already, or names a disabled option, is dropped. */
function takeText() {
  const text = typedTag()
  if (!text) return
  setSearch('', false)
  const entry = entries.value.find((item) => isNamed(item, text)) ?? entryOf(text)
  if (entry.disabled || isChosen(entry)) return
  emit('select', entry.value, entry.raw)
  commit([...selected.value, entry])
}
// A submit that leaves the focus in the field takes it too. No text is refused here.
useHeldText({
  inputs: () => [input.value],
  problems: () => [''],
  unread: () => typedTag() !== '',
  settle: takeText,
  keepsTyping: () => typedTag() !== '',
  cancel: () => tags.value && setSearch('', false),
  hush: () => {},
  texts: () => [search.value],
  off: () => props.disabled,
  report: () => {},
})

function onInput(event: Event) {
  if (!searchable.value) return
  const el = event.target as HTMLInputElement
  const holds = composition.holds(event)
  const rest = holds ? null : splitTokens(el.value)
  if (rest !== null) el.value = rest
  setSearch(el.value, true, holds)
  open()
}
function onCompositionEnd(event: Event) {
  composition.end()
  // A choice or a press outside has emptied the field by then.
  if (untold || search.value) onInput(event)
}

function onKeydown(event: KeyboardEvent) {
  if (off.value || isImeKey(event)) return
  const key = event.key
  if (!isOpen.value) {
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || (key === ' ' && !searchable.value)) {
      event.preventDefault()
      open()
      // An arrow also moves: the list opens with an option ready for Enter.
      if (key !== 'Enter' && key !== ' ') void nextTick(() => active.value < 0 && listbox.onKeydown(event))
    }
    if ((key === 'Backspace' || key === 'Delete') && !multiple.value && canClear.value) {
      event.preventDefault()
      clear()
    } else if (key === 'Backspace') removeLast()
    return
  }
  if (key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    close()
    return
  }
  if (key === 'Tab') return leave()
  if (key === 'Backspace') return removeLast()
  if (key === 'Enter' && active.value < 0) {
    event.preventDefault()
    return
  }
  // Home and End move the caret in a field the person types in.
  if (searchable.value && (key === 'Home' || key === 'End') && search.value === '') return void listbox.onKeydown(event)
  if (listbox.onKeydown(event)) return
  // A field that cannot be typed in: a letter jumps to the option that starts with it.
  if (!searchable.value && key.length === 1 && key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) listbox.typeahead(key)
}
function removeLast() {
  if (!multiple.value || search.value !== '' || !selected.value.length) return
  remove(selected.value[selected.value.length - 1]!)
}

function onSelectorDown(event: MouseEvent) {
  if (off.value) return
  // The focus stays in (or goes to) the field; a click on a tag button or the clear button is theirs.
  if ((event.target as HTMLElement).closest('[data-part="tag-remove"], [data-part="clear"]')) return
  if (event.target !== input.value) event.preventDefault()
  input.value?.focus()
  if (isOpen.value && !searchable.value) close()
  else open()
}
function onFocus(event: FocusEvent) {
  focused.value = true
  emit('focus', event)
}
function onBlur(event: FocusEvent) {
  focused.value = false
  // Another window came to the front: the field still has the focus of this page, and a tag that is half typed stays as it is.
  if (!typedTag() || document.activeElement !== input.value) leave()
  emit('blur', event)
  field.onFieldBlur()
}

// ---- rendering helpers -----------------------------------------------------------------------------------------

/** The content of an option row or of the chosen value: the `option` slot, the option's own content, or its label. */
const OptionContent: FunctionalComponent<{ entry: SelectEntry; row?: boolean }> = (p) => {
  // `row` arrives as an attribute without a value: present means true.
  if (p.row !== undefined && p.row !== false && slots.option) return slots.option({ ...p.entry.raw, value: p.entry.value, label: p.entry.label }) as VNode[]
  return p.entry.slot ? (p.entry.slot() as VNode[]) : p.entry.label
}
OptionContent.props = ['entry', 'row']

const drawnTags = computed(() => heldTags.value ?? selected.value)
const shownTags = computed(() => (props.maxTagCount === null ? drawnTags.value : drawnTags.value.slice(0, props.maxTagCount)))
const restCount = computed(() => drawnTags.value.length - shownTags.value.length)
const hasValue = computed(() => chosen.value.length > 0)
const canClear = computed(() => props.allowClear && hasValue.value && !off.value)
const emptyText = computed(() => props.notFoundContent || config.t('ispa.select.empty', 'No data'))
// `:not-found-content="null"` is the way to show no list at all when there is nothing to choose.
const showPanel = computed(() => isOpen.value && (rows.value.length > 0 || props.notFoundContent !== null || Boolean(slots.notFoundContent)))

const describedby = computed(() => field.describedBy(attrs['aria-describedby'], `${id}-value`))
const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style as never }))
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})
// Literal class names so the Tailwind scanner finds them.
const MIN_HEIGHT: Record<string, string> = { xs: 'min-h-(--control-h-xs)', sm: 'min-h-(--control-h-sm)', base: 'min-h-(--control-h)', md: 'min-h-(--control-h-md)', lg: 'min-h-(--control-h-lg)' }

defineExpose({ focus: () => input.value?.focus(), blur: () => input.value?.blur(), open, close, input })
</script>

<template>
  <span
    ref="root"
    class="i-select group/select relative inline-flex min-w-0 align-middle in-[.ant-form-item]:w-full in-[.i-form-item]:w-full"
    :class="[multiple ? MIN_HEIGHT[size] : CONTROL_HEIGHT[size], FIELD_TEXT[size], fieldWidth(rootAttrs.class, 'min-w-[120px] in-[.ant-form-item]:min-w-0 in-[.i-form-item]:min-w-0'), 'pointer-coarse:text-base', rootAttrs.class]"
    :style="rootAttrs.style"
    :data-size="size"
    :data-open="isOpen ? '' : undefined"
  >
    <span
      class="flex min-w-0 flex-1 items-center gap-1"
      :class="[FIELD_BOX, FIELD_RADIUS[size], multiple ? ['relative flex-wrap py-[3px]', SELECT_MANY_PADDING[size]] : SELECT_PADDING[size], tone, off ? FIELD_DISABLED : 'cursor-pointer']"
      data-part="selector"
      data-focus-ring
      :aria-disabled="off ? 'true' : undefined"
      @mousedown="onSelectorDown"
    >
      <template v-if="multiple">
        <span v-for="entry in shownTags" :key="String(entry.value)" class="inline-flex max-w-full items-center gap-1 rounded-sm bg-surface-sunken pl-2 pr-1 text-ink" :class="SELECT_TAG[size]" data-part="tag">
          <slot name="tagRender" v-bind="{ label: entry.label, value: entry.value, closable: !off, option: entry.raw, onClose: () => remove(entry) }">
            <template v-if="entryAvatar(entry) !== null">
              <img v-if="entryAvatar(entry)" :src="entryAvatar(entry)!" alt="" class="-ml-1 size-4 shrink-0 rounded-full object-cover" loading="lazy" data-part="tag-avatar" />
              <span v-else class="-ml-1 grid size-4 shrink-0 place-items-center rounded-full bg-primary-soft text-[8px] font-semibold text-primary-ink" aria-hidden="true" data-part="tag-avatar">{{ initialsOf(entry.label) }}</span>
            </template>
            <span class="truncate"><OptionContent :entry="entry" /></span>
            <button
              v-if="!off"
              type="button"
              tabindex="-1"
              class="relative before:absolute before:-inset-1 pointer-coarse:before:-inset-3.5 flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-muted hover:text-ink"
              :aria-label="config.t('ispa.select.remove', 'Remove')"
              data-part="tag-remove"
              @mousedown.prevent
              @click="remove(entry)"
            >
              <svg class="size-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path :d="CLOSE_ICON" /></svg>
            </button>
          </slot>
        </span>
        <span v-if="restCount > 0" class="inline-flex items-center rounded-sm bg-surface-sunken px-2 text-ink" :class="SELECT_TAG[size]" data-part="tag-rest">+ {{ restCount }}</span>
      </template>

      <!-- Only a field that takes text needs room for it beside the tags. -->
      <span class="relative flex flex-1 items-center" :class="[multiple && searchable ? 'min-w-10' : 'min-w-0', multiple ? SELECT_TAG_LINE[size] : null]">
        <!-- The chosen label and the placeholder sit under the input, and give way to typed text. -->
        <span v-if="!multiple && hasValue && search === ''" class="pointer-events-none absolute inset-0 flex items-center truncate" :class="isOpen && searchable ? 'text-ink-faint' : null" data-part="value">
          <span class="truncate"><OptionContent :entry="selected[0]!" /></span>
        </span>
        <span v-else-if="!hasValue && search === '' && placeholder" class="pointer-events-none absolute inset-0 flex items-center truncate text-ink-faint" data-part="placeholder">{{ placeholder }}</span>
        <input
          :id="field.id()"
          ref="input"
          class="h-full w-0 min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none disabled:cursor-not-allowed"
          :class="[NATIVE_CONTROL_RESET, searchable ? null : 'cursor-pointer caret-transparent']"
          v-bind="inputAttrs"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-haspopup="listbox"
          :aria-expanded="isOpen ? 'true' : 'false'"
          :aria-controls="`${id}-list`"
          :aria-activedescendant="isOpen && active >= 0 ? optionId(active) : undefined"
          :aria-autocomplete="searchable ? 'list' : undefined"
          :aria-busy="loading ? 'true' : undefined"
          :aria-invalid="state === 'error' ? 'true' : undefined"
          :aria-required="($attrs['aria-required'] as 'true' | 'false' | undefined) ?? field.required()"
          :aria-describedby="describedby"
          :value="search"
          :readonly="!searchable"
          :disabled="off"
          @input="onInput"
          @compositionstart="composition.start"
          @compositionend="onCompositionEnd"
          @keydown="onKeydown"
          @focus="onFocus"
          @blur="onBlur"
        />
        <!-- The input stays empty, so its description carries the chosen labels to assistive technology. -->
        <span :id="`${id}-value`" hidden data-part="value-text">{{ selected.map((entry) => entry.label).join(', ') }}</span>
      </span>

      <!-- Beside several values it is out of the flow, so that it does not wrap with the tags. -->
      <span class="flex size-4 shrink-0 items-center justify-center text-ink-faint" :class="multiple ? 'absolute inset-y-0 end-2 my-auto' : null" data-part="suffix">
        <span v-if="loading" class="size-3 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" aria-hidden="true" data-part="loading" />
        <!--
          Not a tab stop, and shown in place of the arrow while the pointer is over the field, or always on a screen
          without hover. The keyboard clears with Backspace, or Delete for a single value.
        -->
        <button
          v-else-if="canClear"
          type="button"
          tabindex="-1"
          class="relative hidden size-4 cursor-pointer items-center justify-center rounded-full group-hover/select:flex before:absolute before:-inset-1 pointer-coarse:before:-inset-3.5 hover:text-ink-muted [@media(hover:none)]:flex"
          :aria-label="config.t('ispa.select.clear', 'Clear')"
          data-part="clear"
          @mousedown.prevent
          @click="clear"
        >
          <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path :d="CLOSE_ICON" /></svg>
        </button>
        <svg v-if="!loading" class="size-3.5 transition-transform duration-fast motion-reduce:transition-none" :class="[isOpen ? 'rotate-180' : null, canClear ? 'group-hover/select:hidden [@media(hover:none)]:hidden' : null]" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="arrow">
          <path d="M5 8l5 5 5-5" />
        </svg>
      </span>
    </span>

    <Teleport v-if="onPage" :to="floatTarget(root)">
      <div
        v-if="showPanel"
        :id="`${id}-list`"
        ref="panel"
        class="i-select-list fixed top-0 left-0 z-(--z-tip) max-h-64 animate-fade-in overflow-y-auto not-data-placement:invisible rounded-lg bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border forced-colors:border forced-colors:border-[CanvasText]"
        :class="[PANEL_POP, GLASS]"
        role="listbox"
        :aria-multiselectable="multiple ? 'true' : undefined"
        :aria-label="(attrs['aria-label'] as string | undefined) ?? labelText(input) ?? (placeholder || undefined)"
        @mousedown.prevent
        @scroll="scrollTop = ($event.target as HTMLElement).scrollTop"
      >
        <div v-if="!rows.length" class="px-3 py-4 text-center text-ink-faint" data-part="empty">
          <slot name="notFoundContent">{{ emptyText }}</slot>
        </div>
        <!--
          A long list keeps its full height in one box and pushes the rendered rows down with padding. The height
          never changes while rows are swapped, so the browser has no moment to clamp the scroll position.
        -->
        <div v-else :style="virtual ? { boxSizing: 'border-box', height: `${rows.length * ROW}px`, paddingTop: `${slice.before}px` } : undefined" role="presentation" data-part="rows">
          <template v-for="row in shown" :key="row.key">
            <div v-if="row.kind === 'group'" class="flex items-center px-3 text-xs text-ink-faint" :class="rich ? 'h-12' : 'h-8'" role="presentation" data-part="group">{{ row.label }}</div>
            <div
              v-else
              :id="optionId(row.index)"
              class="flex cursor-pointer items-center gap-2 rounded-md px-3"
              :class="[
                rich ? 'h-12' : 'h-8',
                isOff(row.entry) ? 'cursor-not-allowed text-ink-faint forced-colors:text-[GrayText]' : null,
                row.index === active && !isOff(row.entry) ? 'bg-surface-sunken inset-ring-2 inset-ring-focus forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]' : null,
                isChosen(row.entry) ? 'bg-primary-soft font-semibold' : null,
                row.entry.group ? 'pl-6' : null,
                row.index < STAGGER_LIMIT ? OPTION_STAGGER : null,
              ]"
              :style="row.index < STAGGER_LIMIT ? { '--i': row.index } : undefined"
              role="option"
              :aria-selected="isChosen(row.entry) ? 'true' : 'false'"
              :aria-disabled="isOff(row.entry) ? 'true' : undefined"
              :aria-setsize="virtual ? visible.length : undefined"
              :aria-posinset="virtual ? row.index + 1 : undefined"
              @mousemove="listbox.setActive(row.index)"
              @click="choose(row.entry)"
            >
              <template v-if="isRichEntry(row.entry) && !slots.option">
                <img v-if="entryAvatar(row.entry)" :src="entryAvatar(row.entry)!" alt="" class="size-6 shrink-0 rounded-full object-cover" loading="lazy" data-part="option-avatar" />
                <span v-else-if="entryAvatar(row.entry) !== null" class="grid size-6 shrink-0 place-items-center rounded-full bg-primary-soft text-[10px] font-semibold text-primary-ink" aria-hidden="true" data-part="option-avatar">{{ initialsOf(row.entry.label) }}</span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate" data-part="option-label"><OptionContent :entry="row.entry" row /></span>
                  <span v-if="entryDescription(row.entry)" class="block truncate text-xs font-normal text-ink-muted" data-part="option-description">{{ entryDescription(row.entry) }}</span>
                </span>
              </template>
              <span v-else class="min-w-0 flex-1 truncate"><OptionContent :entry="row.entry" row /></span>
              <svg v-if="multiple && isChosen(row.entry)" class="size-3.5 shrink-0 text-primary-ink" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3.5 8.5l3 3 6-6.5" />
              </svg>
            </div>
          </template>
        </div>
      </div>
    </Teleport>
  </span>
</template>
