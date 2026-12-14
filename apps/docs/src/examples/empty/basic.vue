<script setup lang="ts">
import { ref } from 'vue'

const posts = ref<string[]>([])
</script>

<template>
  <div class="grid gap-6 p-6 lg:grid-cols-2">
    <i-box>
      <h2 class="text-sm font-semibold">Posts</h2>
      <ul v-if="posts.length" class="divide-y divide-border text-sm">
        <li v-for="post in posts" :key="post" class="py-2">{{ post }}</li>
      </ul>
      <i-empty v-else title="No posts yet" description="Posts you write appear here, newest first.">
        <template #action>
          <i-button variant="primary" @click="posts.push('My first post')">Write a post</i-button>
        </template>
      </i-empty>
      <i-button v-if="posts.length" variant="ghost" @click="posts = []">Delete all posts</i-button>
    </i-box>

    <i-box>
      <h2 class="text-sm font-semibold">Search results</h2>
      <i-empty icon="magnify" title="No posts match these filters" description="Try a wider date range, or clear the filters to see every post.">
        <template #action>
          <i-button>Clear filters</i-button>
        </template>
      </i-empty>
    </i-box>

    <i-box>
      <h2 class="text-sm font-semibold">Default text</h2>
      <i-empty />
    </i-box>
  </div>
</template>
