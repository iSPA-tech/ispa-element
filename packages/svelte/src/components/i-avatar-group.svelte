<!--
  What it does: Avatars of several people, overlapping, with the rest counted in one chip.
  Docs: https://element.ispa.tech/components/avatar-group
-->
<script module lang="ts">
  export interface IAvatarGroupItem {
    name: string
    src?: string
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/avatar-group.css'
  import { avatarGroupRecipe, bemClasses } from '@ispa-tech/element-core'
  import { setContext } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'
  import IAvatar, { AVATAR_GROUP } from './i-avatar.svelte'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The people. Without a `src` the initials of the name are drawn. */
    items?: IAvatarGroupItem[]
    /** How many avatars are shown; the rest are counted in one "+N" chip. */
    max?: number
    /** An avatar size: `small`, `default`, `large` or a number of pixels. */
    size?: string | number
    /** Names the group. */
    label?: string
  }
  let { items = [], max = 4, size = 'default', label, class: className, ...rest }: Props = $props()
  setContext(AVATAR_GROUP, true)
  const text = getTexts()
  const look = $derived(bemClasses(avatarGroupRecipe, { size: size !== '' && Number.isFinite(Number(size)) ? 'pixels' : String(size) }))
  const people = $derived(items.filter((item) => !!item && typeof item.name === 'string'))
  const limit = $derived(Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 4)
  const hidden = $derived(people.slice(limit))
  const names = $derived(hidden.map((person) => person.name).join(', '))
  const moreName = $derived(text('ispa.avatar-group.more', '{count} more: {names}').replace('{count}', String(hidden.length)).replace('{names}', names))
  // The first letter of the first two words, by character and not by code unit: an emoji is two of those.
  const initials = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => [...word][0]!.toUpperCase()).join('')
</script>

<div role="group" aria-label={label || text('ispa.avatar-group.label', 'Members')} {...rest} class={[look.root, className]}>
  {#each people.slice(0, limit) as person, index (index)}
    <IAvatar src={person.src || ''} alt={person.name} {size}>{initials(person.name)}</IAvatar>
  {/each}
  {#if hidden.length}<IAvatar alt={moreName} title={names} {size}>+{hidden.length}</IAvatar>{/if}
</div>
