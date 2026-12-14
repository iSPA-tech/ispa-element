<script setup>
import { ref } from 'vue'
import { Button } from 'ant-design-vue'

const tags   = ref(['a', 'b'])   // odd spacing stays
function remove(tag) { tags.value = tags.value.filter((t) => t !== tag) }
</script>

<template>
  <section   class="wrap">
    <a-tag
        v-for="tag in tags"
        :key="tag"
        color="blue"
        :closable="true"
        class="mr-2"
        @close="remove(tag)"
        @click="open(tag)"
    >
        <template #icon><i class="mdi mdi-tag" /></template>
        {{ tag }}
    </a-tag>
    <a-button   type="primary">Untouched</a-button>
  </section>
</template>
