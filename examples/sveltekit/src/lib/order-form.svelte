<script lang="ts">
  import { IButton, ICheckbox, IDatePicker, IFormItem, IInput, IInputNumber, IModal, ISelect, ITextarea } from '@ispa-tech/element-svelte'

  let name = $state('')
  let city = $state<string>()
  let day = $state<Date | null>(null)
  let guests = $state<number | null>(2)
  let error = $state('')
  let open = $state(false)

  function send(event: SubmitEvent) {
    event.preventDefault()
    error = name ? '' : 'Enter a name'
    open = Boolean(name)
  }
</script>

<form onsubmit={send}>
  <IFormItem label="Name" for="name" required status={error ? 'error' : undefined} help={error}>
    <IInput id="name" name="name" aria-describedby="name-help" bind:value={name} />
  </IFormItem>
  <IFormItem label="City" for="city">
    <ISelect id="city" name="city" bind:value={city} showSearch allowClear placeholder="Choose a city" options={[{ value: 'hue', label: 'Hue' }, { value: 'hanoi', label: 'Hanoi' }]} />
  </IFormItem>
  <IFormItem label="Day" for="day">
    <IDatePicker id="day" name="day" bind:value={day} />
  </IFormItem>
  <IFormItem label="Guests" for="guests">
    <IInputNumber id="guests" name="guests" min={1} max={12} bind:value={guests} />
  </IFormItem>
  <IFormItem label="Note" for="note">
    <ITextarea id="note" name="note" rows={3} />
  </IFormItem>
  <IFormItem>
    <ICheckbox name="news">Send me the news</ICheckbox>
  </IFormItem>
  <IButton type="submit" variant="primary">Place the order</IButton>
</form>
<IModal bind:open title="Place this order?">{name}, {guests} guests</IModal>
