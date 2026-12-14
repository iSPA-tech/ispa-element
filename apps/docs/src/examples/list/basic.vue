<script setup lang="ts">
const answers = [
  { id: 1, question: 'What is the first sacrament?', type: 'single choice', answer: 'Baptism', correct: true, score: 2 },
  { id: 2, question: 'Name the four Gospels', type: 'text', answer: 'Matthew, Mark, Luke, John', correct: null, score: null },
  { id: 3, question: 'How many commandments are there?', type: 'number', answer: '12', correct: false, score: 0 },
]
const people = [{ name: 'Minh', note: 'Editor' }, { name: 'Lan', note: 'Reviewer' }]
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="list-vertical">
      <h2 id="list-vertical" class="text-sm font-semibold">Vertical items with a meta block</h2>
      <i-list :data-source="answers" item-layout="vertical" aria-labelledby="list-vertical" data-testid="answers">
        <template #renderItem="{ item }">
          <i-list-item>
            <i-list-item-meta :title="item.question" :description="`Type: ${item.type}`" />
            <div><strong>Answer:</strong> {{ item.answer }}</div>
            <div><strong>Score:</strong> {{ item.score ?? '—' }}</div>
            <template #actions><button type="button" class="cursor-pointer text-primary-ink hover:underline">Mark</button></template>
          </i-list-item>
        </template>
      </i-list>
    </section>

    <section class="space-y-2" aria-labelledby="list-plain">
      <h2 id="list-plain" class="text-sm font-semibold">Horizontal, with an avatar and no lines</h2>
      <i-list :data-source="people" :split="false" aria-labelledby="list-plain" data-testid="people">
        <template #renderItem="{ item }">
          <i-list-item>
            <i-list-item-meta :title="item.name" :description="item.note">
              <template #avatar><i-avatar>{{ item.name.slice(0, 1) }}</i-avatar></template>
            </i-list-item-meta>
            <template #extra><i-tag>{{ item.note }}</i-tag></template>
          </i-list-item>
        </template>
      </i-list>
    </section>

    <section class="space-y-2" aria-labelledby="list-empty">
      <h2 id="list-empty" class="text-sm font-semibold">Without records</h2>
      <i-list :data-source="[]" data-testid="empty" />
    </section>
  </div>
</template>
