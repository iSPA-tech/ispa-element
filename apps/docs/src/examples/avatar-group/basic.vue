<script setup lang="ts">
const team = [
  { name: 'Linh Tran' },
  { name: 'Minh Vuong' },
  { name: 'An Nguyen' },
  { name: 'Bao Le' },
  { name: 'Chi Pham' },
  { name: 'Dung Hoang' },
]
</script>

<template>
  <div class="flex max-w-xl flex-col items-start gap-6 p-6">
    <i-avatar-group :items="team" label="Assignees" />
    <i-avatar-group :items="team.slice(0, 3)" label="Reviewers" size="large" />
    <i-avatar-group :items="team" :max="2" size="small" label="Watchers" />
  </div>
</template>
