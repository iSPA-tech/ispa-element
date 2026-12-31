// What a page of packages/gate/src/data-integrity.spec.ts notes about itself: each `submit` event with the FormData and the framework model of that
// moment. The requests are noted by the test, which is their server: a page sends them to `SENT` for real, as JSON or as the form itself.
export const SENT = '/data-integrity-sent'
type Submit = { form: string; submitter: string | null; formData: Array<[string, string]>; model: unknown; stopped: boolean }

const submits: Submit[] = []
let read: () => unknown = () => null
const copy = (value: unknown) => JSON.parse(JSON.stringify(value ?? null)) as unknown

/** The page says how to read its model. A page without a framework has none. */
export const modelIs = (fn: () => unknown): void => void (read = fn)

/** Hands the values to the server of the test. The test decides when it answers, and what. */
export const send = (values: unknown): Promise<Response> => fetch(SENT, { method: 'POST', body: JSON.stringify(values) })

// Last of all listeners, so `stopped` says whether a component or the page held the browser back. A server that renders the page has no such function.
globalThis.addEventListener?.('submit', (event) => {
  const form = event.target as HTMLFormElement
  submits.push({
    form: form.getAttribute('aria-label') ?? '',
    submitter: (event as SubmitEvent).submitter?.textContent?.trim() ?? null,
    formData: [...new FormData(form)].map(([name, value]) => [name, typeof value === 'string' ? value : value.name]),
    model: copy(read()),
    stopped: event.defaultPrevented,
  })
})
Object.assign(globalThis, { di: { submits: () => submits, model: () => copy(read()) } })
