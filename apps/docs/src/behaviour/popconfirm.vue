<script setup lang="ts">
import { IPopconfirm } from '@ispa-tech/element-vue'
import { ref } from 'vue'

// The component does not send the form around it: the form is there to show that nothing sends it.
const oks = ref(0)
const waiting: { fulfil: () => void; reject: (reason: Error) => void }[] = []
const hold = () => {
  oks.value++
  return new Promise<void>((fulfil, reject) => waiting.push({ fulfil, reject }))
}
// The test answers the oldest OK that still waits.
Object.assign(window, { answerOk: () => waiting.shift()!.fulfil(), rejectOk: () => waiting.shift()!.reject(new Error('Not deleted')) })
</script>

<template>
  <form action="/behaviour-sent" target="sink">
    <input name="title" aria-label="Title" />
    <IPopconfirm title="Delete this post?" @confirm="hold">
      <button type="button">Delete</button>
    </IPopconfirm>
  </form>
  <!-- A destructive question, outside the form. -->
  <IPopconfirm title="Remove this post?" ok-type="danger" @confirm="hold">
    <button type="button">Remove</button>
  </IPopconfirm>
  <p>OK answered: <output>{{ oks }}</output></p>
</template>
