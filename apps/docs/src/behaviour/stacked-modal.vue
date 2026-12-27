<script setup lang="ts">
import { confirm, IConfirm, IModal } from '@ispa-tech/element-vue'
import { ref, watch } from 'vue'
import { expose, held, lowerFirst } from './stacked-modal.ts'

const { hold, answerOk, rejectOk } = held()
const a = ref(false)
const b = ref(false)
const saving = ref(false)
const mounted = ref(true)
const presses = ref(0)
const oks = ref(0)
// An answer closes only the B that asked for it.
let visit = 0
watch(b, (open) => {
  if (open) return
  visit++
  saving.value = false
}, { flush: 'sync' })
async function save() {
  oks.value++
  saving.value = true
  const asked = visit
  try {
    await hold()
    if (visit === asked) b.value = false
  } catch {
    // The dialog stays open.
  } finally {
    if (visit === asked) saving.value = false
  }
}
// The common stack of an admin: a question over a form, whose OK closes both.
const ask = () => confirm({ title: 'Discard?', onOk: () => void (a.value = false) })
expose({
  answerOk,
  rejectOk,
  setA: (open) => (a.value = open),
  setB: (open) => (b.value = open),
  closeBoth: () => (a.value = b.value = false),
  unmount: () => (mounted.value = false),
})
const order = lowerFirst() ? ['a', 'b'] : ['b', 'a']
</script>

<template>
  <IConfirm />
  <button type="button" @click="a = true">Open A</button>
  <button type="button" @click="presses++">Count</button>
  <p>Pressed: <span data-testid="presses">{{ presses }}</span></p>
  <p>OK of B: <output>{{ oks }}</output></p>
  <template v-if="mounted">
    <template v-for="name in order" :key="name">
      <IModal v-if="name === 'a'" v-model="a" title="Modal A" @ok="a = false">
        <input aria-label="Name" />
        <button type="button" @click="b = true">Open B</button>
        <button type="button" @click="ask">Discard</button>
      </IModal>
      <IModal v-else v-model="b" title="Modal B" :confirm-loading="saving" @ok="save">
        <input aria-label="Reason" />
      </IModal>
    </template>
  </template>
</template>
