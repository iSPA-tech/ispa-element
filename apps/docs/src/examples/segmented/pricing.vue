<!-- The billing switch is i-segmented, and the prices are i-count in odometer mode. -->
<script setup lang="ts">
import { computed, ref } from 'vue'

// Prices are for illustration only.
const cycles = [
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly (save 20%)', value: 'yearly' },
]
const plans = [
  {
    name: 'Basic',
    hint: 'One workspace',
    monthly: 10,
    yearly: 8,
    features: ['3 projects', '40 basic templates', '7 days of history'],
  },
  {
    name: 'Pro',
    hint: 'For teams, with unlimited history',
    monthly: 25,
    yearly: 20,
    features: ['Unlimited projects', 'Up to 10 members', 'Unlimited history', 'Priority support'],
  },
]

const cycle = ref<'monthly' | 'yearly'>('monthly')
const plan = ref(1)
const yearly = computed(() => cycle.value === 'yearly')
const price = (index: number) => (yearly.value ? plans[index]!.yearly : plans[index]!.monthly)
</script>

<template>
  <div class="p-4 sm:p-6">
    <div class="mx-auto flex w-[340px] max-w-full flex-col gap-3.5">
      <i-segmented v-model="cycle" :options="cycles" aria-label="Billing cycle" class="self-center" />

      <fieldset class="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0">
        <legend class="sr-only">Plan</legend>
        <label
          v-for="(p, i) in plans"
          :key="p.name"
          class="group relative flex min-h-[108px] cursor-pointer items-center gap-3 rounded-xl bg-surface px-[18px] py-4 text-left inset-ring inset-ring-border transition-shadow duration-base ease-standard has-checked:inset-ring-2 has-checked:inset-ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
        >
          <input v-model="plan" type="radio" name="plan-056" class="pointer-events-none absolute opacity-0" :value="i" />
          <span
            aria-hidden="true"
            class="grid size-[22px] flex-none place-items-center rounded-full inset-ring-2 inset-ring-border-strong transition-shadow duration-base group-has-checked:inset-ring-primary"
          >
            <span class="size-2.5 scale-0 rounded-full bg-primary transition-transform duration-base ease-spring group-has-checked:scale-100 motion-reduce:transition-none" />
          </span>
          <span class="min-w-0 flex-1">
            <b class="flex items-center gap-1.5 text-base font-bold">
              <span>{{ p.name }}</span>
              <em v-if="i === 1" class="inline-flex h-5 shrink-0 items-center rounded-md bg-primary-soft px-2 text-xs font-bold whitespace-nowrap text-primary-ink not-italic">Recommended</em>
            </b>
            <small class="mt-0.5 block text-xs font-medium text-ink-muted">{{ p.hint }}</small>
          </span>
          <span class="shrink-0 text-right">
            <span class="flex items-baseline justify-end text-2xl font-bold">
              <span class="mr-0.5">$</span>
              <i-count :value="price(i)" mode="odometer" duration="slow" />
            </span>
            <small class="block text-xs font-medium text-ink-muted">per month</small>
            <small v-if="yearly" class="block text-xs font-medium whitespace-nowrap text-ink-muted" data-testid="per-year">${{ p.yearly * 12 }} per year</small>
          </span>
        </label>
      </fieldset>

      <!-- Keyed by plan, so each switch replays the stagger. -->
      <ul class="m-0 list-none px-1 pt-1" aria-live="polite">
        <li
          v-for="(f, k) in plans[plan]!.features"
          :key="plan + '-' + k"
          class="flex h-[30px] animate-slide-in items-center gap-2.5 text-sm font-medium text-ink-muted [animation-delay:calc(var(--i)*50ms)]"
          :style="{ '--i': k }"
        >
          <i-icon icon="check" :size="18" class="flex-none text-success" aria-hidden="true" />
          <span>{{ f }}</span>
        </li>
      </ul>

      <i-button variant="primary" size="lg" block data-testid="start">Start with {{ plans[plan]!.name }}</i-button>
    </div>
  </div>
</template>
