<!--
  What it does: A four-segment meter and a checklist that tell the visitor how strong the password they are typing is, without ever blocking the form.
  How to use it: props value, for, minLength, rules, id; slots none; events none.
  Footprint: fluid, height about 28px for the label and the bar, then 20px for each rule.
  Needs: none.
  Docs: https://element.ispa.tech/components/password-strength
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue'
import { checkPassword, defaultPasswordRules, passwordLevel } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IPasswordStrength' })

const props = defineProps({
  /** The password to judge. */
  value: { type: String, default: '' },
  /** The id of the input to follow instead of `value`. */
  for: { type: String, default: '' },
  /** The number for the length rule. */
  minLength: { type: Number, default: 8 },
  /** The ids of the rows to show; the level is always judged by all five rules. */
  rules: { type: Array as PropType<string[]>, default: () => ['length', 'lower', 'upper', 'number', 'symbol'] },
  /** So an input can point `aria-describedby` at the meter. */
  id: { type: String, default: '' },
})

const config = useIspaConfig()
const text = (key: string, fallback: string, vars: Record<string, string> = {}) =>
  Object.entries(vars).reduce((out, [name, value]) => out.replace(`{${name}}`, value), config.t(`ispa.password-strength.${key}`, fallback))

const typed = ref(props.value)
watch(() => props.value, (next) => (typed.value = next))

let input: HTMLElement | null = null
const onInput = (event: Event) => (typed.value = (event.target as HTMLInputElement).value ?? '')
onMounted(() => {
  if (!props.for) return
  input = document.getElementById(props.for)
  if (!input) return
  typed.value = (input as HTMLInputElement).value ?? ''
  input.addEventListener('input', onInput)
})
onBeforeUnmount(() => input?.removeEventListener('input', onInput))

const FALLBACKS: Record<string, string> = {
  length: 'At least {n} characters',
  lower: 'A lowercase letter',
  upper: 'An uppercase letter',
  number: 'A number',
  symbol: 'A symbol',
}
const checked = computed(() => checkPassword(typed.value, defaultPasswordRules(props.minLength)))
const level = computed(() => passwordLevel(typed.value, checked.value.score))
const word = computed(() => (level.value === 0 ? '' : text(['weak', 'fair', 'good', 'strong'][level.value - 1]!, ['Weak', 'Fair', 'Good', 'Strong'][level.value - 1]!)))
const tone = computed(() => (['off', 'danger', 'warning', 'info', 'success'] as const)[level.value])
const shown = computed(() =>
  (props.rules ?? []).filter((id) => id in FALLBACKS).map((id) => ({ id, met: checked.value.passed.includes(id), label: text(id, FALLBACKS[id]!, { n: String(props.minLength) }) })),
)
</script>

<template>
  <div :id="id || undefined" class="i-password-strength grid gap-2 text-sm" :data-level="level">
    <div class="flex items-center justify-between gap-2">
      <span class="text-ink-muted" data-part="label">{{ text('label', 'Password strength') }}</span>
      <span class="font-medium text-ink" aria-live="polite" data-part="level">{{ word }}</span>
    </div>
    <div class="grid h-1.5 grid-cols-4 gap-1" aria-hidden="true" data-part="meter">
      <span v-for="i in 4" :key="i" class="overflow-hidden rounded-full bg-track" data-part="segment">
        <span
          class="block size-full rounded-full opacity-0 transition-opacity duration-fast ease-standard motion-reduce:transition-none data-[tone=danger]:bg-danger-mark data-[tone=danger]:opacity-100 data-[tone=info]:bg-info-mark data-[tone=info]:opacity-100 data-[tone=success]:bg-success-mark data-[tone=success]:opacity-100 data-[tone=warning]:bg-warning-mark data-[tone=warning]:opacity-100"
          :data-tone="i <= level ? tone : 'off'"
          data-part="fill"
        />
      </span>
    </div>
    <ul class="m-0 grid list-none gap-1 p-0" data-part="rules">
      <li v-for="rule in shown" :key="rule.id" class="group/rule flex items-center gap-2 text-ink-muted data-[met=true]:text-ink" :data-rule="rule.id" :data-met="rule.met ? 'true' : 'false'" data-part="rule">
        <svg class="size-4 shrink-0 text-ink-faint group-data-[met=true]/rule:hidden" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" data-part="rule-icon"><circle cx="8" cy="8" r="2" /></svg>
        <svg class="hidden size-4 shrink-0 text-success-mark group-data-[met=true]/rule:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="rule-icon"><path d="M3.5 8.5l3 3 6-7" /></svg>
        <span>{{ rule.label }}</span>
        <span class="sr-only group-data-[met=true]/rule:hidden">{{ text('unmet', 'not met') }}</span>
        <span class="sr-only hidden group-data-[met=true]/rule:inline">{{ text('met', 'met') }}</span>
      </li>
    </ul>
  </div>
</template>
