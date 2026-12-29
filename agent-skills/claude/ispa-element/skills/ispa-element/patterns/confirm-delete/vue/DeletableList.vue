<script setup lang="ts">
// Delete with a confirmation beside the button. A failed delete keeps the question open and says what happened.
import { IAlert, IButton, IEmpty, IPopconfirm } from '@ispa-tech/element-vue'
import { nextTick, onMounted, ref } from 'vue'

type Person = { id: number; name: string }

const props = defineProps<{ list: () => Promise<Person[]>; remove: (id: number) => Promise<unknown> }>()

const people = ref<Person[]>([])
const loaded = ref(false)
const failure = ref('')
const done = ref('')
const heading = ref<HTMLElement>()

async function remove(person: Person) {
  failure.value = ''
  done.value = ''
  try {
    await props.remove(person.id)
  } catch (error) {
    failure.value = `${person.name} was not deleted.`
    // Rejecting keeps the popconfirm open with OK usable again.
    throw error
  }
  const at = people.value.findIndex((p) => p.id === person.id)
  people.value = people.value.filter((p) => p.id !== person.id)
  done.value = `${person.name} was deleted.`
  // The button that had the focus is gone: go to the row that took its place, else to the heading.
  setTimeout(async () => {
    await nextTick()
    const buttons = heading.value?.parentElement?.querySelectorAll<HTMLElement>('li button') ?? []
    ;(buttons[Math.min(at, buttons.length - 1)] ?? heading.value)?.focus()
  })
}

onMounted(async () => {
  people.value = await props.list()
  loaded.value = true
})
</script>

<template>
  <section class="flex flex-col gap-3">
    <h1 ref="heading" tabindex="-1" class="text-lg font-semibold">People</h1>
    <IAlert v-if="failure" variant="danger" :message="failure" />
    <p role="status" class="text-sm text-ink-muted">{{ done }}</p>
    <IEmpty v-if="loaded && !people.length" description="No people." />
    <ul class="divide-y divide-border">
      <li v-for="person in people" :key="person.id" class="flex items-center justify-between gap-2 py-2">
        <span class="min-w-0 wrap-break-word">{{ person.name }}</span>
        <IPopconfirm
          :title="`Delete ${person.name}?`"
          description="This cannot be undone."
          ok-text="Delete"
          :ok-button-props="{ danger: true }"
          @confirm="remove(person)"
        >
          <IButton danger :aria-label="`Delete ${person.name}`">Delete</IButton>
        </IPopconfirm>
      </li>
    </ul>
  </section>
</template>
