<script setup lang="ts">
import { IActionBar, IAlert, IButton, IEmpty, IInput, IModal, IPopconfirm, ISelect, ITable, ITag, confirm, message } from '@ispa-tech/element-vue'
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'
import ProductForm from '../components/ProductForm.vue'
import {
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  formatMoney,
  MESSAGES,
  PAGE_SIZE,
  readQuery,
  STATUS_COLORS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  writeQuery,
  type ListQuery,
  type Product,
  type SortKey,
  type SortOrder,
} from '../domain'
import { PlusIcon } from '../icons'
import { useLoader } from '../use-loader'

const route = useRoute()
const router = useRouter()

// The applied query lives in the address, so a reload, a link, Back and Forward keep it.
const query = computed(() => readQuery((key) => route.query[key]))
function apply(change: Partial<ListQuery>) {
  void router.push({ query: writeQuery({ ...query.value, page: 1, ...change }) })
}
const search = ref(query.value.q)
watch(() => query.value.q, (q) => (search.value = q))

const { data, loading, failed, reload } = useLoader(() => JSON.stringify(query.value), () => api.list(query.value))
const rows = computed(() => data.value?.rows ?? [])
const total = computed(() => data.value?.total ?? 0)
const filtered = computed(() => Boolean(query.value.q || query.value.category || query.value.status))
// A page past the end, for example after its last row was deleted.
watch(data, (result) => {
  if (result && !result.rows.length && result.total) {
    void router.replace({ query: writeQuery({ ...query.value, page: Math.ceil(result.total / PAGE_SIZE) }) })
  }
})
function clearFilters() {
  search.value = ''
  apply({ q: '', category: '', status: '' })
}

const selected = ref<string[]>([])
watch(() => [query.value.q, query.value.category, query.value.status].join('|'), () => (selected.value = []))

const region = useTemplateRef<HTMLElement>('region')
async function remove(ids: string[]) {
  try {
    await api.remove(ids)
  } catch (error) {
    message.error(MESSAGES.deleteFailed)
    throw error // the confirmation stays open
  }
  message.success(ids.length === 1 ? 'Product deleted' : `${ids.length} products deleted`)
  selected.value = selected.value.filter((id) => !ids.includes(id))
  await reload({ quiet: true })
  // The button that asked went away with its row.
  region.value?.focus()
}
function removeSelected() {
  const ids = [...selected.value]
  confirm({
    title: `Delete ${ids.length} ${ids.length === 1 ? 'product' : 'products'}?`,
    content: 'This cannot be undone.',
    okText: 'Delete',
    okType: 'danger',
    onOk: () => remove(ids),
  })
}

/** `undefined` is closed, `null` a new product. */
const editing = ref<string | null>()
const form = useTemplateRef<InstanceType<typeof ProductForm>>('form')
const closeDialog = () => {
  // While a save runs its answer is still on the way.
  if (!form.value?.saving) editing.value = undefined
}
async function saved() {
  message.success(editing.value === null ? 'Product created' : 'Product saved')
  editing.value = undefined
  // Quiet, so the row that has the focus stays in place.
  await reload({ quiet: true })
}

const columns = computed(() => {
  const order = (key: SortKey) => (query.value.sort === key ? query.value.order || null : null)
  return [
    { title: 'Name', dataIndex: 'name', key: 'name', sorter: true, sortOrder: order('name') },
    { title: 'SKU', dataIndex: 'sku', key: 'sku', responsive: ['lg' as const] },
    { title: 'Category', dataIndex: 'category', key: 'category', responsive: ['xl' as const] },
    { title: 'Price', dataIndex: 'price', key: 'price', numeric: true, sorter: true, sortOrder: order('price'), responsive: ['md' as const] },
    { title: 'Stock', dataIndex: 'stock', key: 'stock', numeric: true, sorter: true, sortOrder: order('stock'), responsive: ['md' as const] },
    { title: 'Status', dataIndex: 'status', key: 'status', responsive: ['md' as const] },
    { title: 'Actions', key: 'actions', align: 'right' as const },
  ]
})

function onTableChange(pagination: { current: number }, _filters: unknown, sorter: { columnKey?: unknown; order?: string | null }) {
  const sort = (sorter.order ? sorter.columnKey : '') as SortKey
  const order = (sorter.order ?? '') as SortOrder
  const sorted = sort !== query.value.sort || order !== query.value.order
  apply({ sort, order, page: sorted ? 1 : pagination.current })
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h1 class="text-2xl font-semibold">Products</h1>
    <div class="flex flex-wrap gap-2">
      <i-button @click="router.push('/products/new')">Full form</i-button>
      <i-button variant="primary" :icon="PlusIcon" @click="editing = null">New product</i-button>
    </div>
  </div>

  <div role="search" class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_12rem_12rem]">
    <i-input v-model="search" type="search" allow-clear aria-label="Search products" placeholder="Name or SKU, then Enter" @search="apply({ q: $event })" />
    <i-select aria-label="Category" :model-value="query.category" :options="[{ value: '', label: 'All categories' }, ...CATEGORY_OPTIONS]" @update:model-value="apply({ category: $event as ListQuery['category'] })" />
    <i-select aria-label="Status" :model-value="query.status" :options="[{ value: '', label: 'All statuses' }, ...STATUS_OPTIONS]" @update:model-value="apply({ status: $event as ListQuery['status'] })" />
  </div>
  <p class="mt-3 text-sm text-ink-muted" role="status" data-testid="count">{{ loading ? 'Loading products' : data ? `${total} ${total === 1 ? 'product' : 'products'}` : '' }}</p>

  <section ref="region" aria-label="Product list" tabindex="-1" class="mt-3" :class="{ 'pb-24': selected.length }">
    <i-alert v-if="failed" variant="danger" message="The products did not load." class="mb-3">
      <template #action>
        <i-button @click="reload()">Retry</i-button>
      </template>
    </i-alert>

    <div v-if="!failed || data" class="rounded-lg border border-border bg-surface">
      <i-table
        :columns="columns"
        :data-source="rows"
        row-key="id"
        row-label="name"
        size="middle"
        :loading="loading"
        :pagination="{ current: query.page, pageSize: PAGE_SIZE, total, hideOnSinglePage: true, showSizeChanger: false }"
        :row-selection="{ selectedRowKeys: selected, onChange: (keys: Array<string | number>) => (selected = keys as string[]) }"
        @change="onTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <RouterLink :to="`/products/${record.id}`" class="font-medium text-ink underline underline-offset-2 wrap-anywhere">{{ record.name }}</RouterLink>
            <div class="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-ink-muted md:hidden">
              <i-tag :color="STATUS_COLORS[(record as Product).status]">{{ STATUS_LABELS[(record as Product).status] }}</i-tag>
              <span>{{ formatMoney((record as Product).price) }}</span>
              <span>{{ record.stock }} in stock</span>
            </div>
          </template>
          <template v-else-if="column.key === 'category'">{{ CATEGORY_LABELS[(record as Product).category] }}</template>
          <template v-else-if="column.key === 'price'">{{ formatMoney((record as Product).price) }}</template>
          <i-tag v-else-if="column.key === 'status'" :color="STATUS_COLORS[(record as Product).status]">{{ STATUS_LABELS[(record as Product).status] }}</i-tag>
          <div v-else-if="column.key === 'actions'" class="flex flex-col items-end gap-1 sm:flex-row sm:justify-end">
            <i-button variant="text" size="sm" :aria-label="`Edit ${record.name}`" @click="editing = record.id as string">Edit</i-button>
            <i-popconfirm :title="`Delete ${record.name}?`" description="This cannot be undone." ok-text="Delete" ok-type="danger" placement="left" @confirm="remove([record.id as string])">
              <i-button variant="text" size="sm" danger :aria-label="`Delete ${record.name}`">Delete</i-button>
            </i-popconfirm>
          </div>
        </template>
        <template #emptyText>
          <div v-if="loading" class="py-8">Loading</div>
          <i-empty v-else-if="filtered" title="No matching products" description="Change the search or the filters.">
            <template #action>
              <i-button @click="clearFilters">Clear filters</i-button>
            </template>
          </i-empty>
          <i-empty v-else title="No products yet" description="Add the first one with New product." />
        </template>
      </i-table>
    </div>
  </section>

  <i-action-bar :model-value="selected.length > 0" variant="bulk" :count="selected.length">
    <template #actions>
      <i-button @click="selected = []">Clear selection</i-button>
      <i-button danger @click="removeSelected">Delete selected</i-button>
    </template>
  </i-action-bar>

  <i-modal :model-value="editing !== undefined" :title="editing === null ? 'New product' : 'Edit product'" :width="640" :footer="null" destroy-on-close @cancel="closeDialog">
    <ProductForm v-if="editing !== undefined" ref="form" :product-id="editing" name="dialog" autofocus @saved="saved" @cancel="closeDialog" />
  </i-modal>
</template>
