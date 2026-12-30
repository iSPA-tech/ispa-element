<!--
  What it does: Action button that also renders as a link, with colour variants, five sizes and a loading state.
  How to use it: props variant, shape, size, loading, disabled, block, as, to, href, nativeType, ariaLabel, title, danger, ghost, icon, glow, done, doneFor; slots icon, left, default, right; events click, update:done.
  Footprint: fluid, height 24px xs, 28px sm (compact), 32px base (default), 36px md, 40px lg, from the --control-h tokens.
  Needs: none.
  Docs: https://element.ispa.tech/components/button
-->
<script setup lang="ts">
import { BUTTON_BUSY, BUTTON_DEPTH, BUTTON_DISABLED, BUTTON_FORCED, BUTTON_FORCED_LINK, BUTTON_ICON_ONLY, BUTTON_LOOK, BUTTON_LOOK_DANGER, BUTTON_LOOK_OFF, BUTTON_PRESS, BUTTON_SIZE, guardBusySubmit, warnUnknownValue, withoutHover } from '@ispa-tech/element-core'
import { computed, h, isVNode, onBeforeUnmount, ref, useAttrs, useSlots, watch, watchEffect, watchPostEffect, type Component, type PropType, type VNode } from 'vue'
import { useIspaConfig } from '../config'
import { isEmptyNodes } from '../containers-panels'
import { useRouterLink } from '../composables/router-link'

// Attributes are bound by hand below so the class list is built once, in a fixed order.
defineOptions({ name: 'IButton', inheritAttrs: false })

const emit = defineEmits(['click', 'update:done'])

const props = defineProps({
  /**
   * The look of the button. `danger` as a value is deprecated: mark a destructive action with the `danger` prop
   * (`<IButton danger>`). The value keeps working and keeps its soft fill.
   */
  variant: { type: String, default: 'default' },
  /** `default`, `flat` or `circle`. A `circle` with an icon and no label is a real circle; with a label it is a pill. */
  shape: { type: String, default: 'default' },
  size: { type: String, default: 'base' },
  loading: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  block: { type: Boolean, default: false },
  as: { type: String, default: 'button' },
  to: { type: [String, Object, Array] as PropType<string | Record<string, unknown> | unknown[] | null>, default: null },
  href: { type: String, default: '' },
  nativeType: { type: String, default: 'button' },
  ariaLabel: { type: String, default: '' },
  title: { type: String, default: '' },
  /** A destructive action: red in the style of the variant (filled for primary, outlined for default, text for link and ghost). */
  danger: { type: Boolean, default: false },
  /** A see-through button for a coloured or busy background: the fill goes, the edge and text keep the colour. */
  ghost: { type: Boolean, default: false },
  /** An icon before the label, as a VNode or a component. The `icon` slot overrides it. */
  icon: { type: [Object, Function] as PropType<VNode | Component | null>, default: null },
  /** A ring of light that turns around an enabled button (not `link` or `text`). Only with the look and motion switches. */
  glow: { type: Boolean, default: false },
  /** The action is finished: a check icon takes the icon's place and the button turns the success tone of its variant. Works with `v-model:done`. Passing it, even as `false`, lets a button without an icon grow smoothly for the spinner and the check. */
  done: { type: Boolean, default: undefined },
  /** Milliseconds `done` stays on before the button asks to clear it with `update:done`; 0 leaves it to the page. */
  doneFor: { type: Number, default: 0 },
})

const attrs = useAttrs()
const config = useIspaConfig()
const slots = useSlots()
// The application's RouterLink when the plugin option `router` is on; otherwise links are plain anchors.
const routerLink = useRouterLink()

// Inactive when disabled or while loading. Only `disabled` sets the native attribute: a loading button stays focusable, so the
// person who pressed it keeps the focus and a screen reader can say that it is busy.
const isDisabled = computed(() => props.disabled || props.loading)
// A `to` target makes it a link even when `as` stays at its default: a plain <button> silently ignores `to`,
// and pages pass `:to` without `as` throughout.
// `href` does the same.
const resolvedAs = computed(() => (props.as !== 'button' ? props.as : props.to ? 'router-link' : props.href ? 'a' : 'button'))
const isButton = computed(() => resolvedAs.value === 'button')
const asRouterLink = computed(() => resolvedAs.value === 'router-link' && !!routerLink)
const hasIconSlot = computed(() => Boolean(slots.icon || props.icon))
// The `icon` prop: a VNode is rendered as it is, a component is instantiated.
const IconNode = () => (props.icon ? (isVNode(props.icon) ? props.icon : h(props.icon as Component)) : null)

// Class strings below are the admin's, unchanged.
// Normal weight for every variant, primary included, as the old admin draws its buttons (the old admin is the visual authority).
const baseClass = 'inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all'
const iconClass = 'i-button__icon'
// The glow layer is out of flow and `hidden` until the look switch; its sweep turns under the motion switch. The only
// class the button itself gains is `depth:relative`, so without the switches it renders as it does without the option.
const GLOW_RING = 'pointer-events-none absolute -inset-[3px] hidden overflow-hidden rounded-[inherit] p-[2px] opacity-70 depth:block [mask-image:linear-gradient(#000_0_0),linear-gradient(#000_0_0)] [mask-clip:content-box,border-box] [mask-composite:exclude]'
const GLOW_SWEEP = 'absolute top-1/2 left-1/2 aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2 bg-[image:conic-gradient(from_0deg,transparent,var(--color-primary)_25%,transparent_50%,var(--color-info)_75%,transparent)] expressive:animate-spin-slow'

const sizeClasses: Record<string, string> = BUTTON_SIZE

const shapeClasses: Record<string, string> = {
  flat: 'rounded-none',
  default: 'rounded-md',
  circle: 'rounded-full',
}

// The variants on design tokens are in the core, where the compiled CSS reads them too; they need no dark: classes, because the tokens
// swap in dark mode. Raw colour names stay for existing call sites.
const variantEnabledClasses: Record<string, string> = {
  ...BUTTON_LOOK,
  gray:
    'bg-gray-50 text-gray-600 inset-ring-gray-500/10 hover:bg-gray-100 ' +
    'dark:bg-gray-400/10 dark:text-gray-400 dark:inset-ring-gray-400/20 dark:hover:bg-gray-400/20',
  red:
    'bg-red-50 text-red-700 inset-ring-red-600/10 hover:bg-red-100 ' +
    'dark:bg-red-400/10 dark:text-red-400 dark:inset-ring-red-400/20 dark:hover:bg-red-400/20',
  yellow:
    'bg-yellow-50 text-yellow-800 inset-ring-yellow-600/20 hover:bg-yellow-100 ' +
    'dark:bg-yellow-400/10 dark:text-yellow-500 dark:inset-ring-yellow-400/20 dark:hover:bg-yellow-400/20',
  green:
    'bg-green-50 text-green-700 inset-ring-green-600/20 hover:bg-green-100 ' +
    'dark:bg-green-400/10 dark:text-green-400 dark:inset-ring-green-400/20 dark:hover:bg-green-400/20',
  blue:
    'bg-blue-50 text-blue-700 inset-ring-blue-700/10 hover:bg-blue-100 ' +
    'dark:bg-blue-400/10 dark:text-blue-400 dark:inset-ring-blue-400/30 dark:hover:bg-blue-400/20',
  indigo:
    'bg-indigo-50 text-indigo-700 inset-ring-indigo-700/10 hover:bg-indigo-100 ' +
    'dark:bg-indigo-400/10 dark:text-indigo-400 dark:inset-ring-indigo-400/30 dark:hover:bg-indigo-400/20',
  purple:
    'bg-purple-50 text-purple-700 inset-ring-purple-700/10 hover:bg-purple-100 ' +
    'dark:bg-purple-400/10 dark:text-purple-400 dark:inset-ring-purple-400/30 dark:hover:bg-purple-400/20',
  // The admin's old colour buttons (the base styles plus app.css btn-success, btn-info, btn-warning, btn-help): filled with white
  // text, or white with a coloured edge that fills on hover.
  // Fills dark enough for white text; yellow takes dark text instead.
  'solid-green': 'bg-green-700 text-white hover:bg-green-800 inset-ring-transparent',
  'solid-cyan': 'bg-cyan-700 text-white hover:bg-cyan-800 inset-ring-transparent',
  'solid-yellow': 'bg-yellow-400 text-gray-900 hover:bg-yellow-500 inset-ring-transparent',
  'solid-indigo': 'bg-indigo-600 text-white hover:bg-indigo-700 inset-ring-transparent',
  'outline-green': 'bg-surface text-green-700 dark:text-green-400 inset-ring-green-400 hover:bg-green-700 hover:text-white dark:hover:text-white hover:inset-ring-transparent',
  'outline-cyan': 'bg-surface text-cyan-700 dark:text-cyan-400 inset-ring-cyan-400 hover:bg-cyan-700 hover:text-white dark:hover:text-white hover:inset-ring-transparent',
  pink:
    'bg-pink-50 text-pink-700 inset-ring-pink-700/10 hover:bg-pink-100 ' +
    'dark:bg-pink-400/10 dark:text-pink-400 dark:inset-ring-pink-400/20 dark:hover:bg-pink-400/20',
}

// `danger` and `ghost` restyle the variant they are on. Keys are the resolved variant names.
const dangerClasses: Record<string, string> = BUTTON_LOOK_DANGER
const ghostFillClasses: Record<string, string> = {
  primary: 'bg-transparent text-primary-ink inset-ring-primary hover:bg-primary-soft',
  neutral: 'bg-transparent text-ink inset-ring-border-strong hover:bg-surface-hover',
  dashed: 'bg-transparent text-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-border-strong hover:text-primary-ink',
}
const dangerGhostClasses = 'bg-transparent text-danger-ink inset-ring-danger hover:bg-danger-soft'

const variantDisabledClasses: Record<string, string> = {
  ...BUTTON_LOOK_OFF,
  gray:
    'bg-gray-50 text-gray-600 inset-ring-gray-500/10 ' +
    'dark:bg-gray-400/10 dark:text-gray-400 dark:inset-ring-gray-400/20',
  red:
    'bg-red-50 text-red-700 inset-ring-red-600/10 ' +
    'dark:bg-red-400/10 dark:text-red-400 dark:inset-ring-red-400/20',
  yellow:
    'bg-yellow-50 text-yellow-800 inset-ring-yellow-600/20 ' +
    'dark:bg-yellow-400/10 dark:text-yellow-500 dark:inset-ring-yellow-400/20',
  green:
    'bg-green-50 text-green-700 inset-ring-green-600/20 ' +
    'dark:bg-green-400/10 dark:text-green-400 dark:inset-ring-green-400/20',
  blue:
    'bg-blue-50 text-blue-700 inset-ring-blue-700/10 ' +
    'dark:bg-blue-400/10 dark:text-blue-400 dark:inset-ring-blue-400/30',
  indigo:
    'bg-indigo-50 text-indigo-700 inset-ring-indigo-700/10 ' +
    'dark:bg-indigo-400/10 dark:text-indigo-400 dark:inset-ring-indigo-400/30',
  purple:
    'bg-purple-50 text-purple-700 inset-ring-purple-700/10 ' +
    'dark:bg-purple-400/10 dark:text-purple-400 dark:inset-ring-purple-400/30',
  pink:
    'bg-pink-50 text-pink-700 inset-ring-pink-700/10 ' +
    'dark:bg-pink-400/10 dark:text-pink-400 dark:inset-ring-pink-400/20',
}

const variantKeyMap: Record<string, string> = {
  default: 'neutral',
  muted: 'ghost',
  secondary: 'ghost',
  success: 'tone-success',
  warning: 'tone-warning',
  danger: 'tone-danger',
  info: 'tone-info',
}

// `done`: the check and the success tone. The look of a disabled button wins; a loading one shows the check.
const isDone = computed(() => props.done === true)
// A page that uses `done` gets a slot for the icon. An icon of the page keeps its 16px in every state. Without one the
// button is as wide as its label (the negative margin takes the gap back), and the slot grows for the spinner and the check.
const hasStateSlot = computed(() => props.done !== undefined || props.doneFor > 0)
const slotClass = computed(() => [
  'inline-grid shrink-0 place-items-center',
  hasIconSlot.value
    ? 'size-4'
    : ['h-4 overflow-hidden transition-[width,margin] duration-base ease-smooth', isDone.value || props.loading ? 'w-4' : 'w-0 -me-1.5'],
])
const doneClasses: Record<string, string> = {
  primary: 'bg-success text-white hover:opacity-90 inset-ring-transparent',
  neutral: 'bg-surface text-success-ink inset-ring-success hover:bg-success-soft',
  dashed: 'bg-surface text-success-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-success hover:bg-success-soft',
  ghost: 'bg-transparent text-success-ink hover:bg-success-soft inset-ring-transparent',
  text: 'bg-transparent text-success-ink hover:bg-success-soft inset-ring-transparent',
  link: 'bg-transparent text-success-ink hover:opacity-80 inset-ring-transparent',
}
const doneFallback = 'bg-success-soft text-success-ink inset-ring-transparent hover:opacity-90'
const DONE_ICON = 'size-4 expressive:animate-icon-pop'
let doneTimer: ReturnType<typeof setTimeout> | null = null
const stopDoneTimer = () => {
  if (doneTimer !== null) clearTimeout(doneTimer)
  doneTimer = null
}
watch(
  () => [props.done, props.doneFor],
  () => {
    stopDoneTimer()
    if (props.done === true && props.doneFor > 0) doneTimer = setTimeout(() => emit('update:done', false), props.doneFor)
  },
  { immediate: true },
)
onBeforeUnmount(stopDoneTimer)

// The variant may come from data, so only the names in the tables count (`constructor` is not one); the rest are gray.
const variantKey = computed(() => {
  const key = (Object.hasOwn(variantKeyMap, props.variant) ? variantKeyMap[props.variant] : undefined) ?? props.variant
  return Object.hasOwn(variantEnabledClasses, key) ? key : 'gray'
})
// A development server says which variant or size it does not know; the names come from the tables that draw them.
try {
  if (process.env.NODE_ENV === 'development')
    watchEffect(() => {
      warnUnknownValue('IButton', 'variant', props.variant, [...new Set([...Object.keys(variantKeyMap), ...Object.keys(variantEnabledClasses)])], 'gray')
      warnUnknownValue('IButton', 'size', props.size, Object.keys(sizeClasses), 'base')
    })
} catch {
  // A page without a bundler has no `process`.
}
// An enabled button that is not a link or text button; the same set the press and lift apply to.
const glowing = computed(() => props.glow && !isDisabled.value && variantKey.value !== 'link' && variantKey.value !== 'text')

// Read while the button renders, because a slot may show its label under a condition.
const isIconOnly = () => props.shape === 'circle' && !props.block && [slots.left, slots.default, slots.right].every((slot) => isEmptyNodes(slot?.()))
// Two paddings in one list would leave the choice to the order of the stylesheet, so the one of the size goes.
const iconOnlySize = (size: string) => `${size.replace(/ px-\S+/, '')} ${BUTTON_ICON_ONLY}`

const buttonClass = () => {
  const key = variantKey.value
  const doneLook = isDone.value && !props.disabled ? (key.startsWith('solid-') ? doneClasses.primary : doneClasses[key] || doneFallback) : null
  const size = (sizeClasses[props.size] || sizeClasses.base)!
  const variants = props.disabled ? variantDisabledClasses : variantEnabledClasses
  // The modifiers apply to an enabled button of a variant that has that style; a disabled one looks disabled.
  // A disabled button looks like the old admin one: one grey look for the filled and the colour variants (a loading one keeps its colour).
  const greyed = props.disabled && !props.loading && (key === 'primary' || key.startsWith('solid-') || key.startsWith('outline-'))
  let look = greyed ? variantDisabledClasses.neutral : variants[key] || variants.gray
  if (!props.disabled) {
    if (props.danger && props.ghost && (key === 'primary' || key === 'neutral')) look = dangerGhostClasses
    else if (props.danger && dangerClasses[key]) look = dangerClasses[key]
    else if (props.ghost && ghostFillClasses[key]) look = ghostFillClasses[key]
  }
  // A loading button keeps its colour and only stops answering the pointer.
  if (props.loading && !props.disabled) look = withoutHover(look!)
  // Expressive layer (data-motion / data-look): a press and a 1px lift on enabled buttons, a soft shadow on filled ones.
  // Link and text buttons stay flat, and disabled or loading ones do nothing.
  const lively = !isDisabled.value && key !== 'link' && key !== 'text'
  const filled = !isDisabled.value && (key === 'primary' || key.startsWith('solid-'))
  return [
    baseClass,
    doneLook ?? look,
    isIconOnly() ? iconOnlySize(size) : size,
    shapeClasses[props.shape] || shapeClasses.default,
    props.block ? 'w-full' : null,
    props.disabled ? BUTTON_DISABLED : null,
    // Without `pointer-events-none`, so a tooltip on it still opens; the click is stopped by `blockInactive`.
    props.loading && !props.disabled ? BUTTON_BUSY : null,
    // After the admin's own classes, so their order stays as it was.
    lively ? BUTTON_PRESS : null,
    filled ? BUTTON_DEPTH : null,
    glowing.value ? 'depth:relative' : null,
    // Forced colours: an edge, or the colour of a link. A disabled link is grey there, so it does not take that colour.
    key === 'link' ? (props.disabled ? null : BUTTON_FORCED_LINK) : key === 'dashed' ? null : BUTTON_FORCED,
    attrs.class,
  ]
}

const resolvedTag = computed(() => {
  if (asRouterLink.value && routerLink) return routerLink
  return resolvedAs.value === 'router-link' || resolvedAs.value === 'a' ? 'a' : 'button'
})

// Only the attributes that apply to the rendered tag: an `href: undefined` handed to RouterLink overrides the
// href it resolves, so a router link would end up with no href (no open-in-new-tab, no URL on hover).
const elementBindings = computed(() => {
  const bindings: Record<string, unknown> = {}
  if (resolvedAs.value === 'router-link' && props.to) {
    if (asRouterLink.value) bindings.to = props.to
    // Without a router only a string target can be an href.
    else if (typeof props.to === 'string') bindings.href = props.to
  }
  if (resolvedAs.value === 'a' && props.href) bindings.href = props.href
  if (isButton.value) {
    if (props.nativeType) bindings.type = props.nativeType
    bindings.disabled = props.disabled
  }
  return bindings
})

const attrsWithoutClass = computed(() => {
  const { class: _class, ...rest } = attrs
  return rest
})

const spinnerClass = computed(() => {
  const sizeClass = props.size === 'lg' || props.size === 'md' ? 'h-4 w-4' : 'h-3 w-3'
  // motion-reduce: an infinite spin never settles under the tokens clamp and would flicker; the ring is static there.
  return `${sizeClass} rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none forced-colors:border-r-[ButtonFace]`
})

// In the capture phase, so an inactive button also stops RouterLink's own listener, a form submit by the Enter key and any
// listener the page adds.
function blockInactive(event: MouseEvent) {
  if (!isDisabled.value) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

// The blocked click covers this button. Its form can still be sent through another submit button (also by Enter in a
// field) or `requestSubmit()`, so while it is loading the `submit` event is stopped too, before the page's handlers.
const root = ref<unknown>(null)
watchPostEffect((onCleanup) => {
  const button = root.value
  if (!(button instanceof HTMLButtonElement) || props.nativeType === 'button' || props.nativeType === 'reset') return
  onCleanup(guardBusySubmit(button))
})
</script>

<template>
  <component
    :is="resolvedTag"
    ref="root"
    :aria-busy="loading ? 'true' : undefined"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :aria-label="ariaLabel || undefined"
    :class="buttonClass()"
    :data-state="isDone ? 'done' : undefined"
    :tabindex="disabled && !isButton ? -1 : undefined"
    :title="title || undefined"
    v-bind="{ ...elementBindings, ...attrsWithoutClass }"
    @click.capture="blockInactive"
    @click="emit('click', $event)"
  >
    <span v-if="glowing" data-part="glow" :class="GLOW_RING" aria-hidden="true"><span data-part="glow-sweep" :class="GLOW_SWEEP" /></span>
    <span v-if="hasStateSlot" :class="slotClass" data-part="icon-slot">
      <svg v-if="isDone" :class="DONE_ICON" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="done-icon"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
      <span v-else-if="loading" :class="[iconClass, spinnerClass]" aria-hidden="true" />
      <slot v-else-if="hasIconSlot" name="icon"><IconNode /></slot>
    </span>
    <template v-else>
      <span v-if="loading" :class="[iconClass, spinnerClass]" aria-hidden="true" />
      <slot v-else-if="hasIconSlot" name="icon"><IconNode /></slot>
    </template>
    <slot name="left" />
    <slot />
    <slot name="right" />
    <span v-if="isDone" class="sr-only" data-part="done-text">{{ config.t('ispa.button.done', 'Done') }}</span>
  </component>
</template>
