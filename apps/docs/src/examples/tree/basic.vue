<script setup lang="ts">
import { ref } from 'vue'

const files = [
  { key: 'docs', title: 'Documents', children: [{ key: 'docs/a', title: 'Contract.pdf' }, { key: 'docs/b', title: 'Archive', children: [{ key: 'docs/b/1', title: '2025.zip' }] }, { key: 'docs/c', title: 'Locked.pdf', disabled: true }] },
  { key: 'pics', title: 'Pictures' },
]
const selected = ref<string[]>([])
const expanded = ref<string[]>(['docs'])
const checked = ref<string[]>([])

// Provinces load their districts when they are opened, after a short wait.
const provinces = ref<Array<Record<string, unknown>>>([
  { uuid: 'p1', name: 'Hanoi', type: 'province' },
  { uuid: 'p2', name: 'Da Nang', type: 'province' },
])
const loadCalls = ref(0)
async function load(node: { dataRef: { uuid: string; children?: unknown[] } }) {
  loadCalls.value++
  await new Promise((r) => setTimeout(r, 400))
  node.dataRef.children = [{ uuid: `${node.dataRef.uuid}-1`, name: 'District 1', isLeaf: true }, { uuid: `${node.dataRef.uuid}-2`, name: 'District 2', isLeaf: true }]
  provinces.value = [...provinces.value]
}
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="tree-select">
      <h2 id="tree-select" class="text-sm font-semibold">Select, with lines and block rows</h2>
      <i-tree v-model:selected-keys="selected" v-model:expanded-keys="expanded" :tree-data="files" show-line block-node aria-labelledby="tree-select" data-testid="files" />
      <p class="text-sm text-ink-muted" data-testid="selected-value">Selected: {{ selected.join(', ') }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="tree-check">
      <h2 id="tree-check" class="text-sm font-semibold">Checkable, all open</h2>
      <i-tree v-model:checked-keys="checked" :tree-data="files" checkable default-expand-all aria-labelledby="tree-check" data-testid="checks" />
      <p class="text-sm text-ink-muted" data-testid="checked-value">Checked: {{ checked.join(', ') }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="tree-load">
      <h2 id="tree-load" class="text-sm font-semibold">Children load when a node opens</h2>
      <i-tree :tree-data="provinces" :field-names="{ key: 'uuid', title: 'name' }" :load-data="load" aria-labelledby="tree-load" data-testid="load">
        <template #title="node">
          <span class="flex items-center gap-2">{{ node.name }} <i-tag v-if="node.type" class="m-0">{{ node.type }}</i-tag></span>
        </template>
      </i-tree>
      <p class="text-sm text-ink-muted" data-testid="load-calls">Loads: {{ loadCalls }}</p>
    </section>
  </div>
</template>
