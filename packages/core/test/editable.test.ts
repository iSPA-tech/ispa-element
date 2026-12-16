import { describe, expect, it } from 'vitest'
import { editOutcome } from '../src/editable.ts'

describe('editOutcome', () => {
  it('saves a changed value', () => {
    expect(editOutcome('New name', 'Old name', true)).toEqual({ kind: 'save', value: 'New name' })
  })

  it('trims the value before it decides and before it saves', () => {
    expect(editOutcome('  New name  ', 'Old name', true)).toEqual({ kind: 'save', value: 'New name' })
    expect(editOutcome('  Old name ', 'Old name', true)).toEqual({ kind: 'unchanged' })
  })

  it('closes without a save when the value is the old one', () => {
    expect(editOutcome('Old name', 'Old name', true)).toEqual({ kind: 'unchanged' })
  })

  it('asks for a value when it is empty and required, whatever the old value was', () => {
    expect(editOutcome('', 'Old name', true)).toEqual({ kind: 'required' })
    expect(editOutcome('   ', 'Old name', true)).toEqual({ kind: 'required' })
    expect(editOutcome('', '', true)).toEqual({ kind: 'required' })
  })

  it('saves an empty value when it is not required, and closes when it was already empty', () => {
    expect(editOutcome('', 'Old name', false)).toEqual({ kind: 'save', value: '' })
    expect(editOutcome('  ', '', false)).toEqual({ kind: 'unchanged' })
  })

  it('treats a missing old value as empty', () => {
    expect(editOutcome('A', null, true)).toEqual({ kind: 'save', value: 'A' })
    expect(editOutcome('A', undefined, true)).toEqual({ kind: 'save', value: 'A' })
  })

  it('changes in case or inner spaces count as a change', () => {
    expect(editOutcome('old name', 'Old name', true)).toEqual({ kind: 'save', value: 'old name' })
    expect(editOutcome('Old  name', 'Old name', true)).toEqual({ kind: 'save', value: 'Old  name' })
  })
})
