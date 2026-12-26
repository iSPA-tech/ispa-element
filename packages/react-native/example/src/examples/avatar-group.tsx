import { IAvatarGroup } from '@ispa-tech/element-react-native'

const team = [{ name: 'Lan Tran' }, { name: 'Minh Vo' }, { name: 'An Le' }, { name: 'Binh Pham' }, { name: 'Chi Do' }, { name: 'Dung Ho' }]

export default function AvatarGroupExample() {
  return <IAvatarGroup label="People working on this order" items={team} max={4} />
}
