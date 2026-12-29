// Stands for the server of the page. Nothing leaves the browser.
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** The answer of a server that refuses fields, such as a 422 of Laravel. */
export class FieldsRefused extends Error {
  constructor(readonly fields: Record<string, string>) {
    super('The server refused some fields')
  }
}

export async function nameTaken(name: string): Promise<boolean> {
  await wait(name === 'slow' ? 1200 : 150)
  if (name === 'offline') throw new Error('No connection')
  return name === 'taken'
}

export async function saveAccount(values: Record<string, unknown>): Promise<void> {
  await wait(150)
  if (values.email === 'used@example.com') throw new FieldsRefused({ email: 'This address already has an account' })
}
