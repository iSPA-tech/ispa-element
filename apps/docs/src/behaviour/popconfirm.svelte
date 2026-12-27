<script lang="ts">
  import { IPopconfirm } from '@ispa-tech/element-svelte'

  let oks = $state(0)
  const waiting: { fulfil: () => void; reject: (reason: Error) => void }[] = []
  const hold = () => {
    oks++
    return new Promise<void>((fulfil, reject) => waiting.push({ fulfil, reject }))
  }
  // The test answers the oldest OK that still waits.
  Object.assign(window, { answerOk: () => waiting.shift()!.fulfil(), rejectOk: () => waiting.shift()!.reject(new Error('Not deleted')) })
</script>

<!-- OK lets the press of the submit button through when the promise fulfils, so the form is sent then and only then. -->
<form action="/behaviour-sent" target="sink">
  <input name="title" aria-label="Title" />
  <IPopconfirm title="Delete this post?" onconfirm={hold}>
    <button type="submit">Delete</button>
  </IPopconfirm>
</form>
<!-- A destructive question, outside the form. -->
<IPopconfirm title="Remove this post?" danger onconfirm={hold}>
  <button type="button">Remove</button>
</IPopconfirm>
<p>OK answered: <output>{oks}</output></p>
