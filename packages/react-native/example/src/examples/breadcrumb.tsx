import { IBreadcrumb } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const path = ['Shop', 'Kitchen', 'Cups', 'Stoneware mug']

export default function BreadcrumbExample() {
  const [depth, setDepth] = useState(path.length)
  // Every crumb but the last one leads back to its level.
  const items = path.slice(0, depth).map((label, level) => ({ label, onPress: level < depth - 1 ? () => setDepth(level + 1) : undefined }))

  return <IBreadcrumb items={items} />
}
