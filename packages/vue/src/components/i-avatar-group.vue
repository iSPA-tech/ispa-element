<!--
  What it does: A row of overlapping avatars for the people on a task, a team or a thread, with one "+N" chip for the rest.
  How to use it: props items, max, size, label; slots none; events none.
  Footprint: fluid, height the height of the chosen avatar size: 32px default, 24px small, 40px large.
  Needs: avatar, popover.
  Docs: https://element.ispa.tech/components/avatar-group
-->
<script setup lang="ts">
import { avatarGroupRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import IAvatar from './i-avatar.vue'
import IPopover from './i-popover.vue'

defineOptions({ name: 'IAvatarGroup' })

type Person = { name: string; src?: string }

const props = defineProps({
  /** The people: `{ name, src? }`. Without a `src` the initials of the name are drawn. */
  items: { type: Array as PropType<Person[]>, default: () => [] },
  /** How many avatars are shown; the rest are counted in one "+N" chip. */
  max: { type: Number, default: 4 },
  /** An `avatar` size: `small`, `default`, `large` or a number of pixels. */
  size: { type: [String, Number] as PropType<string | number>, default: 'default' },
  /** Names the group. Falls back to the string `ispa.avatar-group.label`. */
  label: { type: String, default: '' },
})

const config = useIspaConfig()
// `size="72"` in markup is a string.
const classes = computed(() => recipeClasses(avatarGroupRecipe, { size: props.size !== '' && Number.isFinite(Number(props.size)) ? 'pixels' : String(props.size) }))
const people = computed(() => props.items.filter((item): item is Person => !!item && typeof item.name === 'string'))
const limit = computed(() => (Number.isFinite(props.max) ? Math.max(0, Math.floor(props.max)) : 4))
const shown = computed(() => people.value.slice(0, limit.value))
const hidden = computed(() => people.value.slice(limit.value))
const groupName = computed(() => props.label || config.t('ispa.avatar-group.label', 'Members'))
const names = computed(() => hidden.value.map((person) => person.name).join(', '))
const moreName = computed(() => config.t('ispa.avatar-group.more', '{count} more: {names}').replace('{count}', String(hidden.value.length)).replace('{names}', names.value))

// The first letter of the first two words, as `avatar` does in the Blade view.
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    // By character, not by code unit: an emoji is two of those.
    .map((word) => [...word][0]!.toUpperCase())
    .join('')
</script>

<template>
  <div class="i-avatar-group" :class="classes.root" role="group" :aria-label="groupName">
    <IAvatar v-for="(person, index) in shown" :key="index" :src="person.src || ''" :alt="person.name" :size="size">{{ initials(person.name) }}</IAvatar>
    <!-- A button, so the other names can be read with the keyboard and by touch. -->
    <IPopover v-if="hidden.length" trigger="click">
      <button type="button" class="inline-flex shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" :aria-label="moreName" :title="names" data-part="more">
        <IAvatar :size="size" aria-hidden="true">+{{ hidden.length }}</IAvatar>
      </button>
      <template #content>
        <ul class="m-0 list-none p-0" data-part="more-list">
          <li v-for="(person, index) in hidden" :key="index">{{ person.name }}</li>
        </ul>
      </template>
    </IPopover>
  </div>
</template>
