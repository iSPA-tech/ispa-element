<script lang="ts">
  import { IButton, IForm, IFormItem, IInput, IInputNumber, IRadioGroup } from '@ispa-tech/element-svelte'
  import { modelIs, send } from './record.ts'

  const KINDS = [{ value: 'late', label: 'Late' }, { value: 'lost', label: 'Lost' }]
  let models = $state([{ reason: 'First', copies: 1, kind: 'late' }, { reason: '', copies: 2, kind: 'lost' }])
  let saving = $state([false, false])
  modelIs(() => models)
  async function save(event: SubmitEvent, i: number) {
    event.preventDefault()
    saving[i] = true
    await send(models[i])
    saving[i] = false
  }
</script>

{#each models as model, i}
  <IForm aria-label={`Form ${i + 1}`} onsubmit={(event: SubmitEvent) => save(event, i)}>
    <IFormItem label="Reason" for={`reason-${i}`} help=""><IInput id={`reason-${i}`} name="reason" required data-value-missing="Say why" bind:value={model.reason} /></IFormItem>
    <IFormItem label="Copies" for={`copies-${i}`}><IInputNumber id={`copies-${i}`} name="copies" bind:value={model.copies} /></IFormItem>
    <IFormItem label="Kind" labelId={`kind-${i}-label`}><IRadioGroup name="kind" options={KINDS} aria-labelledby={`kind-${i}-label`} bind:value={model.kind} /></IFormItem>
    <IButton type="submit" loading={saving[i]}>Save</IButton>
  </IForm>
{/each}
