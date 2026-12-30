<script lang="ts">
  import { IDatePicker, IForm, IRangePicker, ITimePicker } from '@ispa-tech/element-svelte'
  import { first, written } from './dates.ts'
  import { modelIs, send } from './record.ts'

  const locale = new URLSearchParams(location.search).get('locale') ?? undefined
  let loan = $state(first())
  modelIs(() => written(loan))
</script>

<IForm aria-label="Loan" onsubmit={(event: SubmitEvent) => (event.preventDefault(), void send(written(loan)))}>
  <p><button type="submit">Save</button></p>
  <p><label>Title <input name="title" bind:value={loan.title} /></label></p>
  <IDatePicker name="due" aria-label="Due" format="DD/MM/YYYY" {locale} bind:value={loan.due} />
  <br />
  <IRangePicker name="period" showTime format="DD/MM/YYYY HH:mm" {locale} bind:value={loan.period} />
  <br />
  <ITimePicker name="at" aria-label="At" format="HH:mm" bind:value={loan.at} />
</IForm>
