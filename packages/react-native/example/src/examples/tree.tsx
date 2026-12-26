import { ITree } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const categories = [
  {
    key: 'kitchen',
    title: 'Kitchen',
    children: [
      { key: 'cups', title: 'Cups and mugs' },
      { key: 'textiles', title: 'Aprons and towels' },
    ],
  },
  { key: 'home', title: 'Home', children: [{ key: 'blankets', title: 'Blankets and throws' }] },
  { key: 'gifts', title: 'Gift cards' },
]

export default function TreeExample() {
  const [expanded, setExpanded] = useState<Array<string | number>>(['kitchen'])
  const [checked, setChecked] = useState<Array<string | number>>(['cups'])

  return <ITree treeData={categories} checkable expandedKeys={expanded} onExpand={setExpanded} checkedKeys={checked} onCheck={setChecked} />
}
