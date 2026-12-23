import '@ispa-tech/element-css/tree.css'
import '@ispa-tech/element-css/tree-node.css'
import { ITree, type ITreeNodeInfo } from '@ispa-tech/element-react'
import { useState } from 'react'

const files = [
  { key: 'docs', title: 'Documents', children: [{ key: 'docs/a', title: 'Contract.pdf' }, { key: 'docs/b', title: 'Archive', children: [{ key: 'docs/b/1', title: '2025.zip' }] }, { key: 'docs/c', title: 'Locked.pdf', disabled: true }] },
  { key: 'pics', title: 'Pictures' },
]
const names = { key: 'uuid', title: 'name' }
type Province = { uuid: string; name: string; type: string; children?: unknown[] }
// The classes of the Vue tag, which has no React version yet.
const TAG = 'me-2 inline-flex h-[22px] items-center gap-1 rounded-sm border px-[7px] text-xs/5 whitespace-nowrap bg-surface-sunken text-ink border-border m-0'

export default function TreeBasic() {
  const [selected, setSelected] = useState<Array<string | number>>([])
  const [expanded, setExpanded] = useState<Array<string | number>>(['docs'])
  const [checked, setChecked] = useState<Array<string | number>>([])

  // Provinces load their districts when they are opened, after a short wait.
  const [provinces, setProvinces] = useState<Province[]>([
    { uuid: 'p1', name: 'Hà Nội', type: 'province' },
    { uuid: 'p2', name: 'Đà Nẵng', type: 'province' },
  ])
  const [loadCalls, setLoadCalls] = useState(0)
  async function load(node: ITreeNodeInfo) {
    setLoadCalls((n) => n + 1)
    await new Promise((r) => setTimeout(r, 400))
    const uuid = node.key as string
    const children = [{ uuid: `${uuid}-1`, name: 'Quận 1', isLeaf: true }, { uuid: `${uuid}-2`, name: 'Quận 2', isLeaf: true }]
    setProvinces((list) => list.map((p) => (p.uuid === uuid ? { ...p, children } : p)))
  }

  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="tree-select">
        <h2 id="tree-select" className="text-sm font-semibold">Select, with lines and block rows</h2>
        <ITree selectedKeys={selected} onSelect={setSelected} expandedKeys={expanded} onExpand={setExpanded} treeData={files} showLine blockNode aria-labelledby="tree-select" data-testid="files" data-gate-target />
        <p className="text-sm text-ink-muted" data-testid="selected-value">Selected: {selected.join(', ')}</p>
      </section>

      <section className="space-y-2" aria-labelledby="tree-check">
        <h2 id="tree-check" className="text-sm font-semibold">Checkable, all open</h2>
        <ITree checkedKeys={checked} onCheck={setChecked} treeData={files} checkable defaultExpandAll aria-labelledby="tree-check" data-testid="checks" data-gate-target />
        <p className="text-sm text-ink-muted" data-testid="checked-value">Checked: {checked.join(', ')}</p>
      </section>

      <section className="space-y-2" aria-labelledby="tree-load">
        <h2 id="tree-load" className="text-sm font-semibold">Children load when a node opens</h2>
        <ITree
          treeData={provinces}
          fieldNames={names}
          loadData={load}
          aria-labelledby="tree-load"
          data-testid="load"
          renderTitle={(node) => (
            <span className="flex items-center gap-2">
              {node.name} {node.type && <span className={TAG}>{node.type}</span>}
            </span>
          )}
        />
        <p className="text-sm text-ink-muted" data-testid="load-calls">Loads: {loadCalls}</p>
      </section>
    </div>
  )
}
