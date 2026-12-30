import './styles.ts'
import '@ispa-tech/element-css/chip-group.css'
import '@ispa-tech/element-css/chip-group-item.css'
import '@ispa-tech/element-css/tree.css'
import '@ispa-tech/element-css/tree-node.css'
import { IChipGroup, ITree, type IChipValue } from '@ispa-tech/element-react'
import { useState } from 'react'
import { KINDS, LOADED, NODES, SAVED } from './later.ts'
import { modelIs, send } from './record.ts'

export default function Later() {
  const [rights, setRights] = useState<Array<string | number>>(SAVED.rights)
  const [kinds, setKinds] = useState<IChipValue[]>(SAVED.kinds)
  const [nodes, setNodes] = useState<Array<Record<string, unknown>>>(NODES)
  modelIs(() => ({ rights, kinds }))
  return (
    <form aria-label="Role" onSubmit={(event) => (event.preventDefault(), void send({ rights, kinds }))}>
      <p><button type="submit">Save</button></p>
      <ITree treeData={nodes} checkedKeys={rights} onCheck={setRights} loadData={async () => setNodes(LOADED)} checkable aria-label="Rights" />
      <IChipGroup value={kinds} onChange={(next) => setKinds(next as IChipValue[])} options={KINDS} multiple name="kinds" label="Kinds" />
    </form>
  )
}
