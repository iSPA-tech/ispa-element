<!--
  What it does: Plan picker with a monthly or yearly billing switch, prices that roll like an odometer, and the feature list of the chosen plan.
  How to use it: props plans, plan, cycle, currency, yearlyNote, name; slots action; events update:plan, update:cycle, change.
  Footprint: fluid.
  Needs: segmented, count, icon.
  Docs: https://element.ispa.tech/components/pricing-toggle
-->
<!-- Ported from Lucian UX/UI Prompt #056 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#056 -->
<!-- Port: the billing switch is i-segmented, the prices are i-count in odometer mode, and the element CSS is Tailwind 4 utilities on the element tokens. -->
<script setup lang="ts">
import { moveIndicator, observeIndicator, type IndicatorBox } from '@ispa-tech/element-core'
import { computed, onBeforeUnmount, onMounted, ref, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { useRestoredBoxes } from '../form-restored'
import ICount from './i-count.vue'
import IIcon from './i-icon.vue'
import ISegmented from './i-segmented.vue'

defineOptions({ name: 'IPricingToggle' })

type Cycle = 'monthly' | 'yearly'
type Plan = {
  name: string
  hint?: string
  /** Price per month when paying monthly. */
  monthly: number
  /** Price per month when paying yearly. */
  yearly: number
  features?: string[]
  recommended?: boolean
}

const props = defineProps({
  plans: { type: Array as PropType<Plan[]>, default: () => [] },
  /** Index of the chosen plan (`v-model:plan`). */
  plan: { type: Number, default: 0 },
  /** `monthly` or `yearly` (`v-model:cycle`). */
  cycle: { type: String as PropType<Cycle>, default: 'monthly' },
  /** ISO 4217 currency code of the prices. */
  currency: { type: String, default: 'VND' },
  /** Short tag beside the billing switch, for example "2 months free". */
  yearlyNote: { type: String, default: '' },
  /** Name of the plan radio buttons in a form. Empty gives a generated one. */
  name: { type: String, default: '' },
})

const emit = defineEmits(['update:plan', 'update:cycle', 'change'])

const config = useIspaConfig()
const id = useId()

const cycleOptions = computed(() => [
  { label: config.t('ispa.pricing.monthly', 'Monthly'), value: 'monthly' },
  { label: config.t('ispa.pricing.yearly', 'Yearly'), value: 'yearly' },
])
// The choice on screen. It follows the props and changes with a click, so the component also works without `v-model`.
const chosen = ref(props.plan)
const billing = ref<Cycle>(props.cycle)
watch(() => props.plan, (value) => (chosen.value = value))
watch(() => props.cycle, (value) => (billing.value = value))
// The segmented control of the billing cycle has radios of its own.
useRestoredBoxes((input) => (input.name === (props.name || id) ? input.value === String(chosen.value) : undefined))
const yearly = computed(() => billing.value === 'yearly')
const selected = computed(() => props.plans[chosen.value] ?? null)
// A whole price has no decimals, any other price has both (the rule of plan-compare). Two fixed objects, so i-count
// sees the same format until the kind of price changes.
const formats = computed(() => {
  const base = { style: 'currency' as const, currency: props.currency }
  return { whole: { ...base, minimumFractionDigits: 0, maximumFractionDigits: 0 }, cents: { ...base, minimumFractionDigits: 2, maximumFractionDigits: 2 } }
})
const priceFormat = (value: number): Intl.NumberFormatOptions => (Number.isInteger(Math.round(value * 100) / 100) ? formats.value.whole : formats.value.cents)
const price = (plan: Plan) => (yearly.value ? plan.yearly : plan.monthly)
const perYear = (plan: Plan) => new Intl.NumberFormat(config.locale(), priceFormat(plan.yearly * 12)).format(plan.yearly * 12)

// True after the first plan change: the feature lines enter then, never on first render.
const moved = ref(false)
// The note wiggles once each time yearly billing is chosen.
const wiggle = ref(false)
let wiggleFrame = 0

function setCycle(next: string | number | null) {
  if (next !== 'monthly' && next !== 'yearly') return
  if (next === billing.value) return
  billing.value = next
  emit('update:cycle', next)
  emit('change', { plan: chosen.value, cycle: next })
  if (next === 'yearly') {
    // Restart the animation even when it is still running.
    wiggle.value = false
    cancelAnimationFrame(wiggleFrame)
    wiggleFrame = requestAnimationFrame(() => {
      wiggle.value = true
    })
  }
}
function setPlan(index: number) {
  if (index === chosen.value) return
  chosen.value = index
  emit('update:plan', index)
  emit('change', { plan: index, cycle: billing.value })
}

// DOM nodes and the observer live in plain variables, not in reactive state (see i-segmented).
let root: HTMLElement | null = null
let highlight: HTMLElement | null = null
let stopObserving: (() => void) | null = null
// Where the highlight was last put: the start of the next move.
let last: IndicatorBox | null = null
let readyFrame = 0
const setRoot = (el: unknown) => {
  root = el as HTMLElement | null
}
const setHighlight = (el: unknown) => {
  highlight = el as HTMLElement | null
}
const activeCard = () => root?.querySelectorAll<HTMLElement>('[data-part="plan"]')[chosen.value] ?? null

/** Put the highlight on the chosen card. Offsets are relative to the fieldset, which is the positioned parent. */
function place() {
  const card = activeCard()
  if (!highlight) return
  highlight.hidden = !card
  if (!card) {
    last = null
    return
  }
  // Translate and scale only: the height changes at once and the scale plays the change (expressive layer rule).
  const next = { offset: card.offsetTop, size: card.offsetHeight }
  moveIndicator(highlight, last, next, { offset: '--y', size: '--h', scale: '--sy' })
  last = next
}

onMounted(() => {
  if (!root) return
  // The observer tells us when the layout changed; place() does the measuring.
  stopObserving = observeIndicator(root, activeCard, place)
  // The first placement has no transition; later moves do.
  readyFrame = requestAnimationFrame(() => highlight?.setAttribute('data-ready', ''))
})
onBeforeUnmount(() => {
  cancelAnimationFrame(readyFrame)
  cancelAnimationFrame(wiggleFrame)
  stopObserving?.()
  stopObserving = null
  root = null
  highlight = null
})
watch(
  chosen,
  () => {
    moved.value = true
    place()
  },
  { flush: 'post' },
)
watch(() => props.plans, place, { flush: 'post' })
</script>

<template>
  <div :ref="setRoot" class="i-pricing-toggle flex w-full max-w-sm flex-col gap-3.5">
    <div class="flex flex-wrap items-center justify-center gap-2" data-part="cycle">
      <ISegmented :model-value="billing" :options="cycleOptions" :aria-label="config.t('ispa.pricing.cycle', 'Billing cycle')" @update:model-value="setCycle" />
      <!-- motion-reduce: the tokens clamp would still run the keyframes in one step; the tag simply stays still. -->
      <span
        v-if="yearlyNote"
        class="inline-flex h-[22px] origin-[20%_50%] items-center rounded-full bg-success-soft px-2 text-xs font-bold whitespace-nowrap text-success-ink motion-reduce:animate-none"
        :class="wiggle ? 'animate-wiggle' : null"
        data-part="note"
        @animationend="wiggle = false"
      >
        {{ yearlyNote }}
      </span>
    </div>

    <fieldset class="relative m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0">
      <legend class="sr-only">{{ config.t('ispa.pricing.plans', 'Plan') }}</legend>
      <!-- A soft glow that slides to the chosen card. The card itself shows the selection at once, with its ring. -->
      <span
        :ref="setHighlight"
        class="pointer-events-none absolute inset-x-0 top-0 z-1 h-(--h) origin-top translate-y-(--y) scale-y-(--sy) rounded-xl shadow-[0_18px_34px_-22px_var(--color-primary)] data-ready:transition-[translate,scale] duration-slow ease-spring motion-reduce:transition-none"
        aria-hidden="true"
        hidden
        data-part="highlight"
      />
      <label
        v-for="(p, i) in plans"
        :key="i"
        class="group relative flex min-h-[108px] cursor-pointer items-center gap-3 rounded-xl bg-surface px-[18px] py-4 text-left inset-ring inset-ring-border transition-shadow duration-base ease-standard has-checked:inset-ring-2 has-checked:inset-ring-primary-mark has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus motion-reduce:transition-none"
        data-part="plan"
      >
        <input type="radio" class="pointer-events-none absolute opacity-0" :name="name || id" :value="i" :checked="i === chosen" @change="setPlan(i)" />
        <span
          class="grid size-[22px] flex-none place-items-center rounded-full inset-ring-2 inset-ring-border-strong transition-shadow duration-base group-has-checked:inset-ring-primary-mark motion-reduce:transition-none"
          aria-hidden="true"
        >
          <span class="size-2.5 scale-0 rounded-full bg-primary-mark transition-transform duration-base ease-spring group-has-checked:scale-100 motion-reduce:transition-none" />
        </span>
        <span class="min-w-0 flex-1">
          <b class="flex flex-wrap items-center gap-1.5 text-base font-bold">
            <span>{{ p.name }}</span>
            <em v-if="p.recommended" class="inline-flex h-5 shrink-0 items-center rounded-md bg-primary-soft px-2 text-xs font-bold whitespace-nowrap text-primary-ink not-italic">{{
              config.t('ispa.pricing.recommended', 'Recommended')
            }}</em>
          </b>
          <small v-if="p.hint" class="mt-0.5 block text-xs text-ink-muted">{{ p.hint }}</small>
        </span>
        <span class="shrink-0 text-right" data-part="price">
          <span class="flex items-baseline justify-end text-2xl font-bold">
            <ICount :value="price(p)" mode="odometer" duration="slow" :format="priceFormat(price(p))" />
          </span>
          <small class="block text-xs text-ink-muted">{{ config.t('ispa.pricing.per_month', 'per month') }}</small>
          <small v-show="yearly" class="block text-xs whitespace-nowrap text-ink-muted" data-part="per-year"
            >{{ perYear(p) }} {{ config.t('ispa.pricing.per_year', 'per year') }}</small
          >
        </span>
      </label>
    </fieldset>

    <!-- One list per plan, so a plan change shows a list that was hidden, which restarts its entrance. -->
    <div aria-live="polite" data-part="features">
      <ul v-for="(p, i) in plans" v-show="i === chosen" :key="i" class="group/features m-0 list-none px-1 pt-1" :data-moved="moved ? '' : undefined">
        <li
          v-for="(feature, k) in p.features ?? []"
          :key="k"
          class="flex min-h-[30px] items-center gap-2.5 text-sm text-ink-muted [animation-delay:calc(var(--i)*50ms)] group-data-moved/features:animate-slide-in motion-reduce:animate-none"
          :style="{ '--i': k }"
        >
          <IIcon icon="check" :size="18" class="flex-none text-success-mark" aria-hidden="true" />
          <span>{{ feature }}</span>
        </li>
      </ul>
    </div>

    <div v-if="$slots.action && selected" data-part="action">
      <slot name="action" :plan="selected" :index="chosen" :cycle="billing" />
    </div>
  </div>
</template>
