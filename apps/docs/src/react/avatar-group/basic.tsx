import '@ispa-tech/element-css/avatar.css'
import '@ispa-tech/element-css/avatar-group.css'
import { IAvatarGroup } from '@ispa-tech/element-react'

const team = [
  { name: 'Linh Tran' },
  { name: 'Minh Vuong' },
  { name: 'An Nguyen' },
  { name: 'Bao Le' },
  { name: 'Chi Pham' },
  { name: 'Dung Hoang' },
]

export default function AvatarGroupBasic() {
  return (
    <div className="flex max-w-xl flex-col items-start gap-6 p-6">
      <IAvatarGroup data-gate-target items={team} label="Assignees" />
      <IAvatarGroup data-gate-target items={team.slice(0, 3)} label="Reviewers" size="large" />
      <IAvatarGroup data-gate-target items={team} max={2} size="small" label="Watchers" />
    </div>
  )
}
