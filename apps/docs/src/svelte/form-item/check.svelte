<script lang="ts">
  import { IButton, IForm, IFormItem, IInput, IRadioGroup, ISelect, ITextarea } from '@ispa-tech/element-svelte'

  const cities = [{ value: '', label: 'Choose a city' }, { value: 'paris', label: 'Paris' }, { value: 'tokyo', label: 'Tokyo' }]
  let sent = $state('Not sent')

  function send(event: SubmitEvent) {
    event.preventDefault()
    sent = `Sent: ${[...new FormData(event.target as HTMLFormElement).values()].join(' | ')}`
  }
</script>

<div class="max-w-xl p-6">
  <h2 class="mb-4 text-sm font-semibold">Checked by the browser, said under the field</h2>
  <IForm onsubmit={send}>
    <IFormItem for="check-name" label="Name" required help="As on your card.">
      <IInput id="check-name" name="name" required autocomplete="name" data-value-missing="Enter your name" />
    </IFormItem>
    <IFormItem for="check-mail" label="Email" required help="">
      <IInput id="check-mail" name="email" type="email" required autocomplete="email" data-value-missing="Enter your email" data-type-mismatch="An email looks like name@example.com" />
    </IFormItem>
    <IFormItem for="check-city" label="City" required help="">
      <ISelect id="check-city" name="city" required data-value-missing="Choose a city" style="width: 100%" options={cities} />
    </IFormItem>
    <IFormItem labelId="plan-label" label="Plan" required help="">
      <IRadioGroup aria-labelledby="plan-label" name="plan" required data-value-missing="Choose a plan" options={[{ value: 'month', label: 'Monthly' }, { value: 'year', label: 'Yearly' }]} />
    </IFormItem>
    <IFormItem for="check-note" label="Note" help="">
      <ITextarea id="check-note" name="note" minlength={10} data-too-short="Write at least 10 characters" />
    </IFormItem>
    <IButton type="submit" size="sm">Send</IButton>
    <IButton type="reset" size="sm">Start again</IButton>
  </IForm>
  <p class="mt-4 text-sm text-ink-muted" data-testid="sent">{sent}</p>
</div>
