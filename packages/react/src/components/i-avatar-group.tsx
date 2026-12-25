'use client'

/*
 * What it does: A row of overlapping avatars for the people on a task, a team or a thread, with one "+N" chip for the rest.
 * Needs: @ispa-tech/element-css/avatar-group.css and avatar.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/avatar-group
 */
import { avatarGroupRecipe, bemClasses } from '@ispa-tech/element-core'
import type { HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { IAvatar } from './i-avatar'

export interface IAvatarGroupItem {
  name: string
  src?: string
}

export interface IAvatarGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The people. Without a `src` the initials of the name are drawn. */
  items?: IAvatarGroupItem[]
  /** How many avatars are shown; the rest are counted in one "+N" chip. */
  max?: number
  /** An avatar size: `small`, `default`, `large` or a number of pixels. */
  size?: string | number
  /** Names the group. */
  label?: string
}

// The first letter of the first two words, by character and not by code unit: an emoji is two of those.
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0]!.toUpperCase())
    .join('')

export function IAvatarGroup({ items = [], max = 4, size = 'default', label, className, ...rest }: IAvatarGroupProps) {
  const { t } = useIspaConfig()
  const { root } = bemClasses(avatarGroupRecipe, { size: size !== '' && Number.isFinite(Number(size)) ? 'pixels' : String(size) })
  const people = items.filter((item) => !!item && typeof item.name === 'string')
  const limit = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 4
  const hidden = people.slice(limit)
  const names = hidden.map((person) => person.name).join(', ')
  const moreName = t('ispa.avatar-group.more', '{count} more: {names}').replace('{count}', String(hidden.length)).replace('{names}', names)

  return (
    <div role="group" aria-label={label || t('ispa.avatar-group.label', 'Members')} {...rest} className={cx(root, className)}>
      {people.slice(0, limit).map((person, index) => (
        <IAvatar key={index} src={person.src || ''} alt={person.name} size={size}>
          {initials(person.name)}
        </IAvatar>
      ))}
      {hidden.length > 0 && (
        <IAvatar alt={moreName} title={names} size={size} data-part="more">
          +{hidden.length}
        </IAvatar>
      )}
    </div>
  )
}
