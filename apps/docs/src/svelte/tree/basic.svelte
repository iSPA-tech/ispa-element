<script lang="ts">
  import { ITag, ITree, type ITreeItem } from '@ispa-tech/element-svelte'

  const archive = { key: 'docs/b', title: 'Archive', children: [{ key: 'docs/b/1', title: '2025.zip' }] }
  const files: ITreeItem[] = [
    { key: 'docs', title: 'Documents', children: [{ key: 'docs/a', title: 'Contract.pdf' }, archive, { key: 'docs/c', title: 'Locked.pdf', disabled: true }] },
    { key: 'pics', title: 'Pictures' },
  ]
  let selected = $state<string[]>([])
  let checked = $state<string[]>([])
  let loads = $state(0)
  let provinces = $state.raw<ITreeItem[]>([{ key: 'p1', title: hanoi, lazy: true }, { key: 'p2', title: danang, lazy: true }])

  async function load(node: ITreeItem) {
    loads++
    await new Promise((resolve) => setTimeout(resolve, 400))
    const children = [{ key: `${node.key}-1`, title: 'District 1' }, { key: `${node.key}-2`, title: 'District 2' }]
    provinces = provinces.map((one) => (one.key === node.key ? { ...one, children } : one))
  }
</script>

{#snippet province(name: string)}<span class="flex items-center gap-2">{name} <ITag>province</ITag></span>{/snippet}
{#snippet hanoi()}{@render province('Hanoi')}{/snippet}
{#snippet danang()}{@render province('Da Nang')}{/snippet}

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="tree-select">
    <h2 id="tree-select" class="text-sm font-semibold">Select, with lines and block rows</h2>
    <ITree items={files} open={['docs']} bind:selected lines block aria-labelledby="tree-select" data-testid="files" />
    <p class="text-sm text-ink-muted" data-testid="selected-value">Selected: {selected.join(', ')}</p>
  </section>

  <section class="space-y-2" aria-labelledby="tree-check">
    <h2 id="tree-check" class="text-sm font-semibold">Checkable, all open</h2>
    <ITree items={files} open={['docs', 'docs/b']} checkable name="file" bind:checked aria-labelledby="tree-check" data-testid="checks" />
    <p class="text-sm text-ink-muted" data-testid="checked-value">Checked: {checked.join(', ')}</p>
  </section>

  <section class="space-y-2" aria-labelledby="tree-load">
    <h2 id="tree-load" class="text-sm font-semibold">Children load when a node opens</h2>
    <ITree items={provinces} loadData={load} aria-labelledby="tree-load" data-testid="load" />
    <p class="text-sm text-ink-muted" data-testid="load-calls">Loads: {loads}</p>
  </section>
</div>
