<script setup lang="ts">
import { IBreadcrumb, ICard, message } from '@ispa-tech/element-vue'
import { useRouter } from 'vue-router'
import ProductForm from '../components/ProductForm.vue'

const { id } = defineProps<{ id?: string }>()
const router = useRouter()
const title = id ? 'Edit product' : 'New product'
const back = () => void router.push('/products')
function saved() {
  message.success(id ? 'Product saved' : 'Product created')
  back()
}
</script>

<template>
  <i-breadcrumb :items="[{ label: 'Products', to: '/products' }, { label: title }]" />
  <h1 class="mt-2 text-2xl font-semibold">{{ title }}</h1>
  <i-card class="mt-6 max-w-3xl">
    <ProductForm :product-id="id ?? null" name="page" @saved="saved" @cancel="back" />
  </i-card>
</template>
