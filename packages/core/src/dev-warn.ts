// The development warning of an adapter for a value a component does not know. Call it only inside the check below, so a
// production build drops the call, and with it this module:
//   try { if (process.env.NODE_ENV === 'development') ... } catch {}
// The bundler of the page replaces `process.env.NODE_ENV`; without one there is no `process`, the read throws and nothing is said.

const said = new Set<string>()

/** Says once for each component, prop and value that `used` is drawn instead. A value that is not set is not a mistake. */
export function warnUnknownValue(component: string, prop: string, value: unknown, supported: readonly string[], used: string): void {
  if (value === undefined || value === null || value === '' || supported.includes(value as string)) return
  const key = `${component} ${prop} ${String(value)}`
  if (said.has(key)) return
  said.add(key)
  console.warn(`[ispa-element] ${component}: unknown ${prop} "${String(value)}". "${used}" is used. Supported values: ${supported.join(', ')}.`)
}
