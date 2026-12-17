<script setup lang="ts">
import { ref } from 'vue'

// The admin people picker: label is the person's name, description the username.
const picture = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%2394a3b8'/%3E%3Ccircle cx='12' cy='9' r='4' fill='white'/%3E%3Cpath d='M4 22c0-5 4-8 8-8s8 3 8 8z' fill='white'/%3E%3C/svg%3E"
const people = [
  { label: 'Nguyễn Văn An', value: 'an', description: 'an.nguyen', avatar: picture },
  { label: 'Trần Thị Bình', value: 'binh', description: 'binh.tran', avatar: '' },
  { label: 'Lê Minh Cường', value: 'cuong', description: 'cuong.le', avatar: '' },
  { label: 'Phạm Thu Hà', value: 'ha', description: 'ha.pham', avatar: picture },
]
const owner = ref<string | undefined>(undefined)
const team = ref<string[]>(['an', 'binh'])
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="people-one">
      <h2 id="people-one" class="text-sm font-semibold">Owner</h2>
      <i-select v-model="owner" :options="people" show-search placeholder="Choose a person" aria-label="Owner" class="w-full" data-testid="owner" />
      <p class="text-sm text-ink-muted" data-testid="owner-value">Owner: {{ owner ?? '' }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="people-many">
      <h2 id="people-many" class="text-sm font-semibold">Team</h2>
      <i-select v-model="team" :options="people" mode="multiple" show-search placeholder="Add people" aria-label="Team" class="w-full" data-testid="team" />
    </section>
  </div>
</template>
