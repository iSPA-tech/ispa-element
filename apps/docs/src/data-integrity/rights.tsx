import './styles.ts'
import '@ispa-tech/element-css/tree.css'
import '@ispa-tech/element-css/tree-node.css'
import { ITree } from '@ispa-tech/element-react'
import { useState } from 'react'
import { modelIs, send } from './record.ts'
import { nodes, PARENTS, SAVED } from './rights.ts'

export default function Rights() {
  const [rights, setRights] = useState<Array<string | number>>(SAVED)
  const [unknown, setUnknown] = useState<Array<string | number>>(SAVED)
  const [told, setTold] = useState<Array<string | number>>([])
  const [first, setFirst] = useState(() => nodes(false))
  const [second, setSecond] = useState(() => nodes(false))
  modelIs(() => ({ rights, unknown, told }))
  return (
    <form aria-label="Role" onSubmit={(event) => (event.preventDefault(), void send({ rights, unknown }))}>
      <p><button type="submit">Save</button></p>
      <ITree treeData={first} checkedKeys={rights} onCheck={setRights} loadData={async () => setFirst(nodes(true))} parentKeys={PARENTS} checkable aria-label="Rights" />
      <ITree treeData={second} checkedKeys={unknown} onCheck={(keys, info) => (setUnknown(keys), setTold(info.unplacedKeys))} loadData={async () => setSecond(nodes(true))} checkable aria-label="Unknown" />
    </form>
  )
}
