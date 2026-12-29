<script setup lang="ts">
import { IPagination } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const page = ref(2)
</script>

<template>
  <IPagination v-model="page" :total="50" :page-size="10" />
</template>
