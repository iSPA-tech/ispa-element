<!--
  What it does: A table that compares plans feature by feature, with a "differences only" switch and an optional seat calculator.
  How to use it: props plans, features, values, differencesOnly, seats, currency, locale, label; slots none; events update:differencesOnly, update:seats.
  Footprint: fluid, min-width 320px, height its rows; the table scrolls sideways inside its own region, the page never does.
  Needs: none.
  Docs: https://element.ispa.tech/components/plan-compare
-->
<script setup lang="ts">
import { safeHref } from '@ispa-tech/element-core'
import { computed, onMounted, ref, watch } from 'vue'
import { useIspaConfig } from '../config'
import { useRestored, useRestoredBoxes } from '../form-restored'

defineOptions({ name: 'IPlanCompare' })

type Plan = { id: string | number; name: string; price: number | string | null; priceLabel?: string; period?: string; description?: string; highlight?: boolean; seatPrice?: number | string; ctaLabel?: string; ctaHref?: string }
type Feature = { id: string | number; label: string; group?: string }
type Cell = boolean | string | number | undefined

const props = defineProps({
  /** The plans, one column each. */
  plans: { type: Array as () => Plan[], default: () => [] },
  /** The features, one row each, in the order to show them. */
  features: { type: Array as () => Feature[], default: () => [] },
  /** `values[featureId][planId]`: `true`, `false`, or a text or number. */
  values: { type: Object as () => Record<string, Record<string, Cell>>, default: () => ({}) },
  /** Hide the rows where every plan has the same value. Works with `v-model:differences-only`. */
  differencesOnly: { type: Boolean, default: false },
  /** Number of seats; `null` hides the calculator. Works with `v-model:seats`. */
  seats: { type: Number, default: null },
  /** ISO 4217 code of the prices. */
  currency: { type: String, default: 'USD' },
  /** BCP 47 locale for the numbers; empty takes the app locale. */
  locale: { type: String, default: '' },
  /** Accessible name of the scroll region. */
  label: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'update:differencesOnly', value: boolean): void; (e: 'update:seats', value: number): void }>()

const config = useIspaConfig()
const text = (key: string, fallback: string) => config.t(`ispa.plan-compare.${key}`, fallback)

const differences = ref(props.differencesOnly)
watch(() => props.differencesOnly, (value) => (differences.value = value))
const count = ref<number | null>(props.seats)
useRestoredBoxes((input) => (input.type === 'checkbox' ? differences.value : undefined))
useRestored()
watch(() => props.seats, (value) => (count.value = value))

const hasId = (item: { id: unknown } | null | undefined) => !!item && (typeof item.id === 'string' || typeof item.id === 'number')
const planList = computed(() => (Array.isArray(props.plans) ? props.plans.filter(hasId) : []))
const featureList = computed(() => (Array.isArray(props.features) ? props.features.filter(hasId) : []))
const cell = (feature: Feature, plan: Plan): Cell => props.values?.[feature.id]?.[plan.id]
const norm = (value: Cell) => (value === undefined || value === null ? false : value)
const same = (feature: Feature) => {
  const [first, ...rest] = planList.value.map((plan) => norm(cell(feature, plan)))
  return rest.every((value) => value === first)
}

// Rows on screen: a heading row where the group changes, then the feature rows that pass the filter.
const rows = computed(() => {
  const out: Array<{ kind: 'group'; label: string } | { kind: 'feature'; feature: Feature }> = []
  let last = ''
  for (const feature of featureList.value) {
    if (differences.value && planList.value.length > 1 && same(feature)) continue
    const group = feature.group ?? ''
    if (group && group !== last) out.push({ kind: 'group', label: group })
    last = group
    out.push({ kind: 'feature', feature })
  }
  return out
})

// Below `sm` one plan is compared at a time, chosen here. Only once the script runs: without it every column stays
// and the table scrolls sideways.
const ready = ref(false)
onMounted(() => (ready.value = true))
const picked = ref<Plan['id'] | null>(null)
const shownId = computed(() => (planList.value.find((plan) => plan.id === picked.value) ?? planList.value.find((plan) => plan.highlight) ?? planList.value[0])?.id)
const column = (plan: Plan) => [plan.highlight ? 'bg-primary-soft' : '', ready.value && plan.id !== shownId.value ? 'max-sm:hidden' : '']
function pick(event: Event) {
  picked.value = planList.value[(event.target as HTMLSelectElement).selectedIndex]?.id ?? null
}

const tag = computed(() => props.locale || config.locale())
const money = (value: number) => {
  try {
    // A whole price has no decimals, any other price has both: $29, $29.50.
    const whole = Number.isInteger(Math.round(value * 100) / 100)
    return new Intl.NumberFormat(tag.value, { style: 'currency', currency: props.currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(value)
  } catch {
    return new Intl.NumberFormat(tag.value).format(value)
  }
}
// A database decimal arrives as text ("29.00").
const isNumber = (n: unknown) => (typeof n === 'number' || (typeof n === 'string' && n.trim() !== '')) && Number.isFinite(Number(n))
const finite = (n: unknown) => (isNumber(n) ? Number(n) : 0)
const priceText = (plan: Plan) => (isNumber(plan.price) ? money(finite(plan.price)) : (plan.priceLabel ?? ''))
const total = (plan: Plan) => (isNumber(plan.price) ? money(finite(plan.price) + finite(plan.seatPrice) * seatCount.value) : (plan.priceLabel ?? ''))
const seatCount = computed(() => Math.max(1, finite(count.value)))
const perSeat = (plan: Plan) =>
  count.value !== null && isNumber(plan.price) && finite(plan.seatPrice) > 0 ? text('per-seat', '+ {price} per seat').replace('{price}', money(finite(plan.seatPrice))) : ''
const forSeats = computed(() => (seatCount.value === 1 ? text('for-one-seat', 'for 1 seat') : text('for-seats', 'for {n} seats').replace('{n}', String(seatCount.value))))
const isText = (value: Cell) => typeof value === 'string' || typeof value === 'number'

function toggle(event: Event) {
  differences.value = (event.target as HTMLInputElement).checked
  emit('update:differencesOnly', differences.value)
}
function setSeats(event: Event) {
  const n = Number.parseInt((event.target as HTMLInputElement).value, 10)
  if (!Number.isFinite(n)) return
  count.value = Math.max(1, n)
  emit('update:seats', count.value)
}

const name = computed(() => props.label || text('label', 'Compare plans'))
const sticky = 'sticky left-0 z-(--z-sticky) bg-surface'
// The look of a text field: a thin ring, neutral on hover, the focus colour with a soft halo on focus.
const field = 'h-9 rounded-md bg-surface px-2 text-sm text-ink inset-ring inset-ring-border-strong outline-0 ring-focus/20 hover:inset-ring-ink-faint/60 focus-visible:inset-ring-focus focus-visible:ring-3'
const cta = 'mt-3 inline-flex min-h-10 items-center rounded-md px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
</script>

<template>
  <div class="i-plan-compare grid grid-cols-[minmax(0,1fr)] gap-4 text-ink">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm">
      <label class="inline-flex cursor-pointer items-center gap-2">
        <input type="checkbox" class="size-4 rounded accent-primary-mark" :checked="differences" @change="toggle" />
        {{ text('differences', 'Show differences only') }}
      </label>
      <label v-if="count !== null" class="inline-flex items-center gap-2">
        {{ text('seats', 'Seats') }}
        <input type="number" min="1" step="1" inputmode="numeric" :class="[field, 'w-24']" :value="count" @input="setSeats" />
      </label>
      <label v-if="planList.length > 1" class="flex w-full items-center gap-2 sm:hidden" data-part="picker">
        {{ text('plan', 'Plan') }}
        <select :class="[field, 'min-w-0 flex-1']" @change="pick">
          <option v-for="plan in planList" :key="plan.id" :selected="plan.id === shownId">{{ plan.name }}</option>
        </select>
      </label>
    </div>
    <div role="region" tabindex="0" :aria-label="name" class="relative isolate overflow-x-auto rounded-xl bg-surface inset-ring inset-ring-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
      <table class="w-full sm:min-w-[40rem] border-separate border-spacing-0 text-start text-sm" :class="ready ? '' : 'min-w-[40rem]'">
        <thead>
          <tr>
            <td :class="[sticky, 'w-28 border-b border-border p-4 sm:w-48 sm:min-w-40']"></td>
            <th v-for="plan in planList" :key="plan.id" scope="col" class="min-w-36 border-b border-border p-4 text-start align-top font-normal" :class="column(plan)" :data-highlight="plan.highlight ? 'true' : undefined">
              <p v-if="plan.highlight" class="m-0 mb-1 inline-block rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-on-primary" data-part="badge">{{ text('recommended', 'Recommended') }}</p>
              <p class="m-0 text-base font-semibold">{{ plan.name }}</p>
              <p class="m-0 mt-1" data-part="price"><span class="text-xl font-semibold tabular-nums">{{ priceText(plan) }}</span><span v-if="plan.period && isNumber(plan.price)" class="text-ink-muted">{{ plan.period }}</span></p>
              <p v-if="perSeat(plan)" class="m-0 text-ink-muted" data-part="per-seat">{{ perSeat(plan) }}</p>
              <p v-if="plan.description" class="m-0 mt-1 text-ink-muted">{{ plan.description }}</p>
              <a v-if="plan.ctaLabel && safeHref(plan.ctaHref)" :href="safeHref(plan.ctaHref)" :class="[cta, plan.highlight ? 'bg-primary text-on-primary hover:bg-primary-hover' : 'bg-surface text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover']">{{ plan.ctaLabel }}</a>
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-for="(row, index) in rows" :key="index">
            <tr v-if="row.kind === 'group'">
              <th scope="rowgroup" :colspan="planList.length + 1" class="border-b border-border bg-surface-sunken px-4 py-2 text-start text-xs font-semibold text-ink-muted">{{ row.label }}</th>
            </tr>
            <tr v-else data-part="row">
              <th scope="row" :class="[sticky, 'border-b border-border px-4 py-3 text-start font-normal text-ink']">{{ row.feature.label }}</th>
              <td v-for="plan in planList" :key="plan.id" class="border-b border-border px-4 py-3" :class="column(plan)">
                <template v-if="isText(cell(row.feature, plan))">{{ cell(row.feature, plan) }}</template>
                <template v-else-if="cell(row.feature, plan) === true">
                  <svg class="size-5 text-success-mark" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" /></svg>
                  <span class="sr-only">{{ text('included', 'Included') }}</span>
                </template>
                <template v-else>
                  <span :class="plan.highlight ? 'text-ink-muted' : 'text-ink-faint'" aria-hidden="true">—</span>
                  <span class="sr-only">{{ text('not-included', 'Not included') }}</span>
                </template>
              </td>
            </tr>
          </template>
        </tbody>
        <tfoot v-if="count !== null">
          <tr>
            <th scope="row" :class="[sticky, 'px-4 py-3 text-start font-semibold']">
              {{ text('total', 'Total') }}
              <span class="block font-normal text-ink-muted" data-part="for-seats">{{ forSeats }}</span>
            </th>
            <td v-for="plan in planList" :key="plan.id" class="px-4 py-3 font-semibold tabular-nums" :class="column(plan)" data-part="total">{{ total(plan) }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>
</template>
