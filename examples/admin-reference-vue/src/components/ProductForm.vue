<!-- Create or edit one product. Used in the dialog of the list and on the full page. -->
<script setup lang="ts">
import { IAlert, IButton, IForm, IFormItem, IInput, IInputNumber, IResult, ISegmented, ISelect, ISkeleton, ITextarea, type ValidateErrorInfo } from '@ispa-tech/element-vue'
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { api } from '../api'
import { blankProduct, CATEGORY_OPTIONS, MESSAGES, SKU_PATTERN, STATUS_OPTIONS, type Product, type ProductInput } from '../domain'
import { FieldError } from '../fake-api'

const props = defineProps<{
  /** `null` makes a new product. */
  productId: string | null
  /** Prefixes the ids of the controls. */
  name: string
  /** Move the focus to the first field once it is there, as a dialog should. */
  autofocus?: boolean
}>()
const emit = defineEmits<{ saved: [product: Product]; cancel: [] }>()

const model = reactive<ProductInput>(blankProduct())
const state = ref<'loading' | 'failed' | 'missing' | 'ready'>('loading')
const root = ref<HTMLElement>()
/** From the press on Save until the answer of the server: a second press does nothing. */
const saving = ref(false)
const saveError = ref('')
const refused = ref<Partial<Record<keyof ProductInput, string>>>({})
let latest = 0
let sending = false

async function load() {
  const request = ++latest
  state.value = 'loading'
  try {
    const found = props.productId === null ? blankProduct() : await api.get(props.productId)
    if (request !== latest) return
    if (!found) return void (state.value = 'missing')
    const { name, sku, category, price, stock, status, description } = found
    Object.assign(model, { name, sku, category, price, stock, status, description })
    state.value = 'ready'
    if (!props.autofocus) return
    await nextTick()
    root.value?.querySelector('input')?.focus()
  } catch {
    if (request === latest) state.value = 'failed'
  }
}
watch(() => props.productId, () => void load(), { immediate: true })

// What the server said about a value goes away when the value changes.
for (const key of ['sku', 'price', 'status'] as const) {
  watch(() => model[key], () => {
    delete refused.value[key]
    if (key === 'status') delete refused.value.price
  })
}

async function skuIsFree(_rule: unknown, value: unknown) {
  if (typeof value !== 'string' || !SKU_PATTERN.test(value)) return
  // The "Unstable check" simulation: a check that rewrites a value each time never settles, so the form gives up
  // and sends `finishFailed` with `outOfDate`.
  if (api.mode === 'unstable') model.description = model.description.endsWith(' ') ? model.description.trimEnd() : `${model.description} `
  let taken: boolean
  try {
    taken = await api.skuTaken(value, props.productId)
  } catch {
    throw new Error(MESSAGES.skuUnchecked)
  }
  if (taken) throw new Error(MESSAGES.skuTaken)
}

const rules = computed(() => ({
  name: [{ required: true, whitespace: true, message: MESSAGES.nameRequired }],
  sku: [
    { required: true, message: MESSAGES.skuRequired },
    { pattern: SKU_PATTERN, message: MESSAGES.skuPattern },
    { validator: skuIsFree },
  ],
  category: [{ required: true, message: MESSAGES.categoryRequired }],
  price: [{ required: true, type: 'number' as const, message: MESSAGES.priceRequired }],
  stock: [{ required: true, type: 'number' as const, message: MESSAGES.stockRequired }],
}))

function onSubmit() {
  saving.value = true
  saveError.value = ''
}

async function onFinish(values: Record<string, unknown>) {
  if (sending) return
  sending = true
  refused.value = {}
  const input = values as ProductInput
  try {
    const product = props.productId === null ? await api.create(input) : await api.update(props.productId, input)
    emit('saved', product)
  } catch (error) {
    if (error instanceof FieldError) {
      refused.value = { ...error.fields }
      await nextTick()
      root.value?.querySelector<HTMLElement>(`#${props.name}_${Object.keys(error.fields)[0]}`)?.focus()
    } else saveError.value = MESSAGES.saveFailed
  } finally {
    sending = false
    saving.value = false
  }
}

function onFinishFailed(info: ValidateErrorInfo) {
  saving.value = false
  // The form gave up without a rule having refused anything. Without this the person would see nothing.
  if (info.outOfDate) saveError.value = MESSAGES.outOfDate
}

defineExpose({ saving })
</script>

<template>
  <div ref="root">
    <i-skeleton v-if="state === 'loading'" :lines="8" />
    <i-result v-else-if="state === 'failed'" status="error" title="The product did not load">
      <template #extra>
        <i-button @click="emit('cancel')">Cancel</i-button>
        <i-button variant="primary" @click="load">Retry</i-button>
      </template>
    </i-result>
    <i-result v-else-if="state === 'missing'" status="404" title="Product not found" sub-title="It may have been deleted.">
      <template #extra>
        <i-button variant="primary" @click="emit('cancel')">Back to products</i-button>
      </template>
    </i-result>

    <i-form v-else :name="name" :model="model" :rules="rules" layout="vertical" @submit="onSubmit" @finish="onFinish" @finish-failed="onFinishFailed">
      <i-alert v-if="saveError" variant="danger" :message="saveError" class="mb-4" />
      <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <i-form-item label="Name" name="name" required>
          <i-input v-model="model.name" />
        </i-form-item>
        <i-form-item label="SKU" name="sku" required validate-first :help="refused.sku" :validate-status="refused.sku ? 'error' : undefined">
          <i-input v-model="model.sku" placeholder="AUD-1001" />
        </i-form-item>
        <i-form-item label="Category" name="category" required>
          <i-select v-model="model.category" :options="CATEGORY_OPTIONS" placeholder="Choose a category" />
        </i-form-item>
        <i-form-item label="Status" name="status">
          <i-segmented v-model="model.status" :options="STATUS_OPTIONS" />
        </i-form-item>
        <i-form-item label="Price (USD)" name="price" required :help="refused.price" :validate-status="refused.price ? 'error' : undefined">
          <i-input-number v-model="model.price" class="w-full" :min="0" :precision="2" />
        </i-form-item>
        <i-form-item label="Stock" name="stock" required>
          <i-input-number v-model="model.stock" class="w-full" :min="0" :precision="0" />
        </i-form-item>
      </div>
      <i-form-item label="Description" name="description">
        <i-textarea v-model="model.description" :rows="3" :maxlength="200" show-count />
      </i-form-item>
      <div class="flex flex-wrap justify-end gap-2">
        <i-button @click="emit('cancel')">Cancel</i-button>
        <i-button native-type="submit" variant="primary" :loading="saving">Save</i-button>
      </div>
    </i-form>
  </div>
</template>
