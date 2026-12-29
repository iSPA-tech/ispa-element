<script setup lang="ts">
// Two dependent selects. The second is emptied when the first changes and shows only the newest answer.
import { IButton, ISelect } from '@ispa-tech/element-vue'
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId } from 'vue'

type Option = { value: string; label: string }

const props = defineProps<{
  countries: () => Promise<Option[]>
  cities: (country: string, signal: AbortSignal) => Promise<Option[]>
}>()

const id = useId()
const countryList = shallowRef<Option[]>([])
const countriesState = ref<'loading' | 'failed' | 'ready'>('loading')
const country = ref<string>()
const cityList = shallowRef<Option[]>([])
const citiesState = ref<'idle' | 'loading' | 'failed' | 'ready'>('idle')
const city = ref<string>()
const countryField = ref<HTMLElement>()
const cityField = ref<HTMLElement>()
let request = 0
let controller: AbortController | undefined

async function loadCountries() {
  countriesState.value = 'loading'
  try {
    countryList.value = await props.countries()
    countriesState.value = 'ready'
  } catch {
    countriesState.value = 'failed'
  }
}

async function loadCities() {
  const mine = ++request
  controller?.abort()
  controller = new AbortController()
  cityList.value = []
  if (country.value === undefined) return void (citiesState.value = 'idle')
  citiesState.value = 'loading'
  try {
    const answer = await props.cities(country.value, controller.signal)
    // The person may have chosen another country meanwhile.
    if (mine !== request) return
    cityList.value = answer
    citiesState.value = 'ready'
  } catch {
    if (mine === request) citiesState.value = 'failed'
  }
}

function chooseCountry(next: unknown) {
  country.value = next as string | undefined
  city.value = undefined
  void loadCities()
}

/** The Retry button goes away, so the focus is put on the field it was about. */
async function retry(load: () => Promise<void>, field?: HTMLElement) {
  await load()
  await nextTick()
  field?.querySelector('input')?.focus()
}

onMounted(loadCountries)
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <div class="flex flex-col gap-3">
    <div ref="countryField" class="flex flex-col gap-1">
      <label :for="`${id}-country`" class="text-sm">Country</label>
      <ISelect
        :id="`${id}-country`"
        :model-value="country"
        :options="countryList"
        :loading="countriesState === 'loading'"
        allow-clear
        placeholder="Choose a country"
        @change="chooseCountry"
      />
      <div v-if="countriesState === 'failed'" class="flex flex-wrap items-center gap-2">
        <p role="alert" class="text-sm text-danger-ink">The countries did not load.</p>
        <IButton size="sm" @click="retry(loadCountries, countryField)">Retry countries</IButton>
      </div>
    </div>
    <div ref="cityField" class="flex flex-col gap-1">
      <label :for="`${id}-city`" class="text-sm">City</label>
      <ISelect
        :id="`${id}-city`"
        v-model="city"
        :options="cityList"
        :disabled="country === undefined"
        :loading="citiesState === 'loading'"
        :not-found-content="citiesState === 'loading' ? 'Loading' : 'No cities'"
        :placeholder="country === undefined ? 'Choose a country first' : 'Choose a city'"
      />
      <div v-if="citiesState === 'failed'" class="flex flex-wrap items-center gap-2">
        <p role="alert" class="text-sm text-danger-ink">The cities did not load.</p>
        <IButton size="sm" @click="retry(loadCities, cityField)">Retry cities</IButton>
      </div>
    </div>
    <p role="status" class="text-sm text-ink-muted">
      {{ citiesState === 'loading' ? 'Loading cities' : city ? `Chosen: ${cityList.find((c) => c.value === city)?.label}` : 'No city chosen' }}
    </p>
  </div>
</template>
