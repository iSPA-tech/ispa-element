<script setup lang="ts">
// Permissions by role in one table. Column and group boxes show a mixed state; only the changes are saved.
import { IAlert, IButton, ICheckbox } from '@ispa-tech/element-vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

type Item = { id: string; label: string }
type Matrix = { roles: Item[]; groups: { label: string; permissions: Item[] }[]; granted: Record<string, string[]> }
type Change = { role: string; permission: string; granted: boolean }

const props = defineProps<{
  load: () => Promise<Matrix>
  save: (changes: Change[]) => Promise<unknown>
}>()

const matrix = shallowRef<Matrix>()
const failed = ref<'' | 'load' | 'save'>('')
const saving = ref(false)
const ticked = shallowRef(new Set<string>())
const saved = shallowRef(new Set<string>())
const message = ref<HTMLElement>()
const justSaved = ref(false)
const cell = (role: string, permission: string) => `${role}:${permission}`
const everyPermission = computed(() => matrix.value?.groups.flatMap((g) => g.permissions) ?? [])

const changes = computed<Change[]>(() =>
  (matrix.value?.roles ?? []).flatMap((role) =>
    everyPermission.value
      .filter((p) => ticked.value.has(cell(role.id, p.id)) !== saved.value.has(cell(role.id, p.id)))
      .map((p) => ({ role: role.id, permission: p.id, granted: ticked.value.has(cell(role.id, p.id)) })),
  ),
)

const all = (role: string, permissions: Item[]) => permissions.every((p) => ticked.value.has(cell(role, p.id)))
const some = (role: string, permissions: Item[]) => !all(role, permissions) && permissions.some((p) => ticked.value.has(cell(role, p.id)))
function tick(role: string, permissions: Item[], on: boolean) {
  const next = new Set(ticked.value)
  for (const p of permissions) on ? next.add(cell(role, p.id)) : next.delete(cell(role, p.id))
  ticked.value = next
  justSaved.value = false
}

async function reload() {
  failed.value = ''
  try {
    const answer = await props.load()
    saved.value = new Set(Object.entries(answer.granted).flatMap(([role, list]) => list.map((p) => cell(role, p))))
    ticked.value = new Set(saved.value)
    matrix.value = answer
  } catch {
    failed.value = 'load'
  }
}

async function submit() {
  if (saving.value || !changes.value.length) return
  saving.value = true
  failed.value = ''
  // What is ticked while the save runs stays a change.
  const sent = new Set(ticked.value)
  try {
    await props.save(changes.value)
    saved.value = sent
    justSaved.value = true
    saving.value = false
    await nextTick()
    // The Save button is off now and cannot keep the focus.
    message.value?.focus()
  } catch {
    failed.value = 'save'
    saving.value = false
  }
}

const warnBeforeUnload = (event: BeforeUnloadEvent) => {
  if (changes.value.length) event.preventDefault()
}
onMounted(() => {
  window.addEventListener('beforeunload', warnBeforeUnload)
  void reload()
})
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnBeforeUnload))
</script>

<template>
  <section class="flex flex-col gap-3">
    <h1 class="text-lg font-semibold">Permissions</h1>
    <IAlert v-if="failed === 'load'" variant="danger" message="The permissions did not load.">
      <template #action><IButton @click="reload">Retry</IButton></template>
    </IAlert>
    <p v-else-if="!matrix" role="status" class="text-sm text-ink-muted">Loading</p>
    <template v-else>
      <IAlert v-if="failed === 'save'" variant="danger" message="Saving failed. Your changes are still here." />
      <div class="overflow-x-auto rounded-lg border border-border">
        <table class="w-full text-sm">
          <caption class="sr-only">Permissions by role</caption>
          <thead>
            <tr class="border-b border-border">
              <th scope="col" class="p-2 text-start font-semibold">Permission</th>
              <th v-for="role in matrix.roles" :key="role.id" scope="col" class="p-2 text-center font-semibold">
                <span class="flex flex-col items-center gap-1">
                  {{ role.label }}
                  <ICheckbox
                    :aria-label="`All permissions for ${role.label}`"
                    :model-value="all(role.id, everyPermission)"
                    :indeterminate="some(role.id, everyPermission)"
                    @update:model-value="(on: boolean) => tick(role.id, everyPermission, on)"
                  />
                </span>
              </th>
            </tr>
          </thead>
          <tbody v-for="group in matrix.groups" :key="group.label">
            <tr class="border-b border-border bg-surface-sunken">
              <th scope="rowgroup" class="p-2 text-start font-semibold">{{ group.label }}</th>
              <td v-for="role in matrix.roles" :key="role.id" class="p-2 text-center">
                <ICheckbox
                  :aria-label="`All ${group.label} permissions for ${role.label}`"
                  :model-value="all(role.id, group.permissions)"
                  :indeterminate="some(role.id, group.permissions)"
                  @update:model-value="(on: boolean) => tick(role.id, group.permissions, on)"
                />
              </td>
            </tr>
            <tr v-for="permission in group.permissions" :key="permission.id" class="border-b border-border">
              <th scope="row" class="p-2 ps-4 text-start font-normal">{{ permission.label }}</th>
              <td v-for="role in matrix.roles" :key="role.id" class="p-2 text-center">
                <ICheckbox
                  :aria-label="`${group.label}: ${permission.label} for ${role.label}`"
                  :model-value="ticked.has(cell(role.id, permission.id))"
                  @update:model-value="(on: boolean) => tick(role.id, [permission], on)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <p ref="message" tabindex="-1" role="status" class="grow rounded-md text-sm text-ink-muted">
          {{ changes.length ? `${changes.length} unsaved changes` : justSaved ? 'Saved.' : 'No changes' }}
        </p>
        <div class="flex gap-2">
          <IButton :disabled="!changes.length || saving" @click="ticked = new Set(saved)">Undo changes</IButton>
          <IButton variant="primary" :disabled="!changes.length" :loading="saving" @click="submit">Save changes</IButton>
        </div>
      </div>
    </template>
  </section>
</template>
