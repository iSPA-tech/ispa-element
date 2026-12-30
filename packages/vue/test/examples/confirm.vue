<script setup lang="ts">
import { confirm, IButton, IConfirm } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const posts = ref(['Spring offers'])
const remove = (post: string) =>
  confirm({ title: 'Delete this post?', content: post, okText: 'Delete', okType: 'danger', onOk: () => (posts.value = posts.value.filter((one) => one !== post)) })
</script>

<template>
  <!-- Once, near the root of the application. -->
  <IConfirm />
  <IButton v-for="post in posts" :key="post" @click="remove(post)">Remove {{ post }}</IButton>
  <p>Posts: {{ posts.length }}</p>
</template>
