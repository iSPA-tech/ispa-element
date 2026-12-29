<!-- A line with the word WRONG in a comment is wrong code; every other line is correct code. -->
<script setup lang="ts">
import { IButton, IButton as Btn, IInput, IModal } from '@ispa-tech/element-vue'
import { AppModal, AppField } from './ui'
const Local = IButton
</script>

<template>
  <IButton id="a" class="b" style="margin: 0" data-test="x" aria-describedby="h" role="button" title="t" />
  <IButton :variant="kind" :size="size" :disabled="!ready" :loading="saving" />
  <IButton v-if="ready" v-show="open" v-for="n in 3" :key="n" @click.prevent="go" />
  <IButton v-bind="attrs" />
  <IButton :[name]="value" @[event]="go" />
  <IInput v-model="email" v-model:model-value.trim="email" autocomplete="email" name="email" inputmode="email" @press-enter="go" @keydown.enter="go" />
  <IModal v-model="open" title="Edit" :confirm-loading="saving" @ok.once="save" @after-close="reset">
    <template #footer><IButton html-type="submit" /></template> <!-- WRONG: html-type is not a prop -->
  </IModal>
  <IButton variant="primry" /> <!-- WRONG -->
  <IButton type="primary" /> <!-- WRONG -->
  <IButton loading-text="Saving" /> <!-- WRONG -->
  <IModal v-model:open="open" /> <!-- WRONG -->
  <IModal @submit-ok="save" /> <!-- WRONG -->
  <Btn variant="outlin" /> <!-- WRONG -->
  <Local variant="outlin" /> <!-- WRONG: a local alias -->
  <AppModal loading-text="a" />
  <AppField modelValue="a" />
  <component :is="which" variant="primry" /> <!-- WRONG: a component chosen at run time -->
  <IButton v-bind="{ loadingText: 'Saving' }" /> <!-- WRONG: inside an object -->
  <IButton color="red" /> <!-- WRONG: the name of an old HTML attribute -->
  <IModal size="lg" /> <!-- WRONG: the name of a native attribute -->
</template>
