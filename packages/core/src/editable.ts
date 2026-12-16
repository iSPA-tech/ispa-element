export type EditOutcome = { kind: 'save'; value: string } | { kind: 'unchanged' } | { kind: 'required' }

/**
 * What to do with the text of an edit field when the visitor confirms it (Enter, the Save button or leaving the field).
 * The text is trimmed first. An empty text in a required field is `required` (stay open and say so); a text equal to
 * the old value is `unchanged` (close without saving); anything else is `save` with the trimmed text.
 */
export function editOutcome(text: string, original: string | null | undefined, required: boolean): EditOutcome {
  const value = text.trim()
  if (value === '' && required) return { kind: 'required' }
  if (value === (original ?? '').trim()) return { kind: 'unchanged' }
  return { kind: 'save', value }
}
