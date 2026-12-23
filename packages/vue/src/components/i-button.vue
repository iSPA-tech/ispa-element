<!--
  What it does: Action button that also renders as a link, with colour variants, five sizes and a loading state.
  How to use it: props variant, shape, size, loading, disabled, block, as, to, href, nativeType, ariaLabel, title, danger, ghost, icon, glow, done, doneFor; slots icon, left, default, right; events click, update:done.
  Footprint: fluid, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.io/components/button
-->
<script setup lang="ts">
import { computed, h, isVNode, onBeforeUnmount, useAttrs, useSlots, watch, type Component, type PropType, type VNode } from 'vue'
import { useIspaConfig } from '../config'
import { useRouterLink } from '../composables/router-link'

// Attributes are bound by hand below so the class list is built once, in a fixed order.
defineOptions({ name: 'IButton', inheritAttrs: false })

const emit = defineEmits(['click', 'update:done'])

const props = defineProps({
  variant: { type: String, default: 'default' },
  shape: { type: String, default: 'default' },
  size: { type: String, default: 'sm' },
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
  /** The action is finished: a check icon takes the icon's place and the button turns the success tone of its variant. Works with `v-model:done`. Passing it, even as `false`, reserves the icon slot so the width never changes. */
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
// Literal class names so the Tailwind scanner finds them. Both apply only under their switch.
const EXPRESSIVE_PRESS = 'expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px'
const EXPRESSIVE_DEPTH = 'depth:shadow-soft depth:hover:shadow-lift'
// The glow layer is out of flow and `hidden` until the look switch; its sweep turns under the motion switch. The only
// class the button itself gains is `depth:relative`, so without the switches it renders as it does without the option.
const GLOW_RING = 'pointer-events-none absolute -inset-[3px] hidden overflow-hidden rounded-[inherit] p-[2px] opacity-70 depth:block [mask-image:linear-gradient(#000_0_0),linear-gradient(#000_0_0)] [mask-clip:content-box,border-box] [mask-composite:exclude]'
const GLOW_SWEEP = 'absolute top-1/2 left-1/2 aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2 bg-[image:conic-gradient(from_0deg,transparent,var(--color-primary)_25%,transparent_50%,var(--color-info)_75%,transparent)] expressive:animate-spin-slow'

const sizeClasses: Record<string, string> = {
  xs: 'px-2 py-1 text-xs',
  sm: 'px-2.5 py-1.5 text-xs',
  // 32px, the height of a `base` input (the middle size of 0.x). The others get their height from the padding.
  base: 'h-8 px-3 text-sm',
  md: 'px-3 py-2 text-sm',
  lg: 'px-3.5 py-2.5 text-sm',
}

const shapeClasses: Record<string, string> = {
  flat: 'rounded-none',
  default: 'rounded-md',
  circle: 'rounded-full',
}

// Brand and neutral variants need no dark: classes, because the tokens swap in dark mode.
const primaryClasses = 'bg-primary text-on-primary hover:bg-primary-hover inset-ring-transparent'
const ghostClasses = 'bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink inset-ring-transparent'
const neutralClasses = 'bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover'

// Semantic variants use design tokens (soft fill, ink text). Raw colour names stay for existing call sites.
const variantEnabledClasses: Record<string, string> = {
  primary: primaryClasses,
  ghost: ghostClasses,
  neutral: neutralClasses,
  'tone-success': 'bg-success-soft text-success-ink inset-ring-transparent hover:opacity-90',
  'tone-warning': 'bg-warning-soft text-warning-ink inset-ring-transparent hover:opacity-90',
  'tone-danger': 'bg-danger-soft text-danger-ink inset-ring-transparent hover:opacity-90',
  'tone-info': 'bg-info-soft text-info-ink inset-ring-transparent hover:opacity-90',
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
  'solid-green': 'bg-green-500 text-white hover:bg-green-600 inset-ring-transparent',
  'solid-cyan': 'bg-cyan-500 text-white hover:bg-cyan-600 inset-ring-transparent',
  'solid-yellow': 'bg-yellow-500 text-white hover:bg-yellow-600 inset-ring-transparent',
  'solid-indigo': 'bg-indigo-500 text-white hover:bg-indigo-600 inset-ring-transparent',
  'outline-green': 'bg-surface text-green-600 inset-ring-green-400 hover:bg-green-600 hover:text-white hover:inset-ring-transparent',
  'outline-cyan': 'bg-surface text-cyan-600 inset-ring-cyan-400 hover:bg-cyan-600 hover:text-white hover:inset-ring-transparent',
  pink:
    'bg-pink-50 text-pink-700 inset-ring-pink-700/10 hover:bg-pink-100 ' +
    'dark:bg-pink-400/10 dark:text-pink-400 dark:inset-ring-pink-400/20 dark:hover:bg-pink-400/20',
}

// The 0.x styles: `link` is text in the brand colour, `dashed` a neutral button with a dashed edge (drawn
// as an outline, so it adds nothing to the height; the focus outline takes its place while focused).
const linkClasses = 'bg-transparent text-primary-ink hover:text-primary inset-ring-transparent'
const dashedClasses = 'bg-surface text-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-border-strong hover:text-primary-ink hover:outline-primary'
variantEnabledClasses.link = linkClasses
// `text`: the text button. The full text colour, no edge, a soft fill on hover. (`ghost` is the muted one.)
variantEnabledClasses.text = 'bg-transparent text-ink hover:bg-surface-sunken inset-ring-transparent'
variantEnabledClasses.dashed = dashedClasses

// `danger` and `ghost` restyle the variant they are on. Keys are the resolved variant names.
const dangerClasses: Record<string, string> = {
  primary: 'bg-danger text-white hover:opacity-90 inset-ring-transparent',
  neutral: 'bg-surface text-danger-ink inset-ring-danger hover:bg-danger-soft',
  dashed: 'bg-surface text-danger-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-danger hover:bg-danger-soft',
  ghost: 'bg-transparent text-danger-ink hover:bg-danger-soft inset-ring-transparent',
  text: 'bg-transparent text-danger-ink hover:bg-danger-soft inset-ring-transparent',
  link: 'bg-transparent text-danger-ink hover:opacity-80 inset-ring-transparent',
}
const ghostFillClasses: Record<string, string> = {
  primary: 'bg-transparent text-primary-ink inset-ring-primary hover:bg-primary-soft',
  neutral: 'bg-transparent text-ink inset-ring-border-strong hover:bg-surface-hover',
  dashed: 'bg-transparent text-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-border-strong hover:text-primary-ink',
}
const dangerGhostClasses = 'bg-transparent text-danger-ink inset-ring-danger hover:bg-danger-soft'

const variantDisabledClasses: Record<string, string> = {
  link: 'bg-transparent text-ink-faint inset-ring-transparent',
  text: 'bg-transparent text-ink-faint inset-ring-transparent',
  dashed: 'bg-surface text-ink-faint inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-border',
  primary: 'bg-primary text-on-primary inset-ring-transparent',
  ghost: 'bg-transparent text-ink-muted inset-ring-transparent',
  neutral: 'bg-surface text-ink-faint inset-ring-border',
  'tone-success': 'bg-success-soft text-success-ink inset-ring-transparent',
  'tone-warning': 'bg-warning-soft text-warning-ink inset-ring-transparent',
  'tone-danger': 'bg-danger-soft text-danger-ink inset-ring-transparent',
  'tone-info': 'bg-info-soft text-info-ink inset-ring-transparent',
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
// The icon slot is a fixed box whenever the page uses `done`, so idle, loading and done are the same width.
const reservesSlot = computed(() => props.done !== undefined || props.doneFor > 0)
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
// An enabled button that is not a link or text button; the same set the press and lift apply to.
const glowing = computed(() => props.glow && !isDisabled.value && variantKey.value !== 'link' && variantKey.value !== 'text')

const resolvedClass = computed(() => {
  const key = variantKey.value
  const doneLook = isDone.value && !props.disabled ? (key.startsWith('solid-') ? doneClasses.primary : doneClasses[key] || doneFallback) : null
  const variants = isDisabled.value ? variantDisabledClasses : variantEnabledClasses
  // The modifiers apply to an enabled button of a variant that has that style; a disabled one looks disabled.
  // A disabled button looks like the old admin one: one grey look for the filled and the colour variants (a loading one keeps its colour).
  const greyed = props.disabled && !props.loading && (key === 'primary' || key.startsWith('solid-') || key.startsWith('outline-'))
  let look = greyed ? variantDisabledClasses.neutral : variants[key] || variants.gray
  if (!isDisabled.value) {
    if (props.danger && props.ghost && (key === 'primary' || key === 'neutral')) look = dangerGhostClasses
    else if (props.danger && dangerClasses[key]) look = dangerClasses[key]
    else if (props.ghost && ghostFillClasses[key]) look = ghostFillClasses[key]
  }
  // Expressive layer (data-motion / data-look): a press and a 1px lift on enabled buttons, a soft shadow on filled ones.
  // Link and text buttons stay flat, and disabled or loading ones do nothing.
  const lively = !isDisabled.value && key !== 'link' && key !== 'text'
  const filled = !isDisabled.value && (key === 'primary' || key.startsWith('solid-'))
  return [
    baseClass,
    doneLook ?? look,
    sizeClasses[props.size] || sizeClasses.sm,
    shapeClasses[props.shape] || shapeClasses.default,
    props.block ? 'w-full' : null,
    props.disabled ? 'pointer-events-none select-none opacity-40 cursor-not-allowed!' : null,
    // Without `pointer-events-none`, so a tooltip on it still opens; the click is stopped by `blockInactive`.
    props.loading && !props.disabled ? 'select-none opacity-40 cursor-not-allowed!' : null,
    // After the admin's own classes, so their order stays as it was.
    lively ? EXPRESSIVE_PRESS : null,
    filled ? EXPRESSIVE_DEPTH : null,
    glowing.value ? 'depth:relative' : null,
    attrs.class,
  ]
})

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
  return `${sizeClass} rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none`
})

// In the capture phase, so an inactive button also stops RouterLink's own listener, a form submit by the Enter key and any
// listener the page adds.
function blockInactive(event: MouseEvent) {
  if (!isDisabled.value) return
  event.preventDefault()
  event.stopImmediatePropagation()
}
</script>

<template>
  <component
    :is="resolvedTag"
    :aria-busy="loading ? 'true' : undefined"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :aria-label="ariaLabel || undefined"
    :class="resolvedClass"
    :data-state="isDone ? 'done' : undefined"
    :tabindex="disabled && !isButton ? -1 : undefined"
    :title="title || undefined"
    v-bind="{ ...elementBindings, ...attrsWithoutClass }"
    @click.capture="blockInactive"
    @click="emit('click', $event)"
  >
    <span v-if="glowing" data-part="glow" :class="GLOW_RING" aria-hidden="true"><span data-part="glow-sweep" :class="GLOW_SWEEP" /></span>
    <span v-if="reservesSlot" class="inline-grid size-4 shrink-0 place-items-center" data-part="icon-slot">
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
