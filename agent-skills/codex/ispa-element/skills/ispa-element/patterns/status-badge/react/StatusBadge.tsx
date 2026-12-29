// One map from the status of one domain to a word and a colour, used everywhere that status is shown.
import { ITag } from '@ispa-tech/element-react'

const badges = {
  active: { label: 'Active', color: 'success' },
  invited: { label: 'Invited', color: 'warning' },
  blocked: { label: 'Blocked', color: 'error' },
} as const

/** The server may send a status this build does not know yet. */
const badge = (status: string) => (Object.hasOwn(badges, status) ? badges[status as keyof typeof badges] : { label: status || 'Unknown', color: 'default' })

export default function StatusBadge({ status }: { status: string }) {
  const { label, color } = badge(status)
  return (
    <ITag color={color} className="self-start">
      {label}
    </ITag>
  )
}
