import { describe, expect, it } from 'vitest'
import { validateValue, type FormRule } from '../src/index.ts'

const errors = async (value: unknown, rule: FormRule, options: Parameters<typeof validateValue>[2] = {}) =>
  (await Promise.race([validateValue(value, [rule], options), new Promise<never>((_, reject) => setTimeout(() => reject(new Error('never settled')), 200))])).errors

describe('validateValue', () => {
  it('a validator may answer with its return value', async () => {
    const label = { label: 'Code' }
    expect(await errors('x', { validator: () => true }, label)).toEqual([])
    expect(await errors('x', { validator: () => false }, label)).toEqual(['Field validation error for Code'])
    expect(await errors('x', { validator: () => false, message: '${label} is taken' }, label)).toEqual(['Code is taken'])
    expect(await errors('x', { validator: () => new Error('Bad') }, label)).toEqual(['Bad'])
    expect(await errors('x', { validator: () => ['One', new Error('Two')] }, label)).toEqual(['One', 'Two'])
  })

  it('a validator that returns what its callback returns still fails', async () => {
    expect(await errors('x', { validator: (_rule, _value, callback) => callback('Bad') })).toEqual(['Bad'])
    expect(await errors('x', { validator: (_rule, _value, callback) => callback() })).toEqual([])
    expect(await errors('x', { validator: (_rule, _value, callback) => void setTimeout(() => callback('Later'), 5) })).toEqual(['Later'])
  })

  it('a rule that only says required accepts a value of any type, with a label as without one', async () => {
    const label = { label: 'Discount' }
    for (const value of [10, 0, true, false, ['a'], new Date(0), { a: 1 }, 'x']) {
      expect(await errors(value, { required: true }, label)).toEqual([])
      expect(await errors(value, { required: true, message: 'Enter a discount' }, label)).toEqual([])
      expect(await errors(value, { required: true })).toEqual([])
    }
    for (const value of [undefined, null, '', []]) {
      expect(await errors(value, { required: true }, label)).toEqual(['Please enter Discount'])
      expect(await errors(value, { required: true, message: 'Enter a discount' }, label)).toEqual(['Enter a discount'])
    }
  })

  it('built-in messages name the field by its label, and say "field" without one', async () => {
    const label = { label: 'Phone' }
    expect(await errors('ab', { min: 3 }, label)).toEqual(['Phone must be at least 3 characters'])
    expect(await errors('ab', { type: 'email' }, label)).toEqual(['Phone is not a valid email'])
    expect(await errors(9, { type: 'number', min: 1, max: 5 }, label)).toEqual(['Phone must be between 1 and 5'])
    expect(await errors(['a'], { type: 'array', len: 2 }, label)).toEqual(['Phone must be exactly 2 in length'])
    expect(await errors('c', { type: 'enum', enum: ['a', 'b'] }, label)).toEqual(['Phone must be one of a, b'])
    expect(await errors('ab', { pattern: /^\d+$/ }, label)).toEqual(['Phone value ab does not match pattern /^\\d+$/'])
    expect(await errors('ab', { min: 3 })).toEqual(['field must be at least 3 characters'])
  })

  it('a label that is the name of a built-in object member is a label like any other', async () => {
    for (const name of ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']) {
      const label = { label: name }
      expect(await errors('ok', { required: true }, label), name).toEqual([])
      expect(await errors(5, { required: true }, label), name).toEqual([])
      expect(await errors('', { required: true }, label), name).toHaveLength(1)
      expect(await errors('', { required: true, message: 'Enter it' }, label), name).toEqual(['Enter it'])
      expect(await errors('ab', { min: 3 }, label), name).toHaveLength(1)
    }
  })

  it('an asyncValidator rule is handed the same rule and source with a label as without one', async () => {
    type Seen = { field?: string; fullField?: string; source?: Record<string, unknown> }
    const seen = async (options: Parameters<typeof validateValue>[2]) => {
      const got: Seen = {}
      const asyncValidator = (rule: Seen, _value: unknown, _callback: unknown, source: Record<string, unknown>) => {
        Object.assign(got, { field: rule.field, fullField: rule.fullField, source })
        return Promise.resolve()
      }
      expect(await errors(7, { asyncValidator } as never, options)).toEqual([])
      return got
    }
    // Every release up to 2026.12.18: the key is "field", whatever the label.
    expect(await seen({})).toEqual({ field: 'field', fullField: 'field', source: { field: 7 } })
    expect(await seen({ label: 'Price', name: 'price' })).toEqual({ field: 'field', fullField: 'Price', source: { field: 7 } })
    expect(await errors(7, { asyncValidator: () => Promise.reject('Taken') } as never, { label: 'Price' })).toEqual(['Taken'])
  })

  it('an asyncValidator rule is called on the rule itself with a label as without one', async () => {
    for (const options of [{}, { label: 'Price' }]) {
      // `this` is the rule, as async-validator calls it.
      const limited = { limit: 5, asyncValidator(this: { limit: number }, _rule: unknown, value: number) { return value > this.limit ? Promise.reject('Too much') : Promise.resolve() } }
      expect(await errors(3, limited as never, options)).toEqual([])
      expect(await errors(7, limited as never, options)).toEqual(['Too much'])
      // A message the function writes on the rule it is handed is the message of the failure.
      const named = { asyncValidator: (rule: { message?: string }) => { rule.message = 'Set inside'; return Promise.reject(new Error('ignored')) } }
      expect(await errors(7, named as never, options)).toEqual(['Set inside'])
    }
  })

  it('built-in messages can be translated', async () => {
    const options = { label: 'Điện thoại', messages: { 'string-min': '${label} cần ít nhất ${min} ký tự', email: '${label} không hợp lệ' } }
    expect(await errors('ab', { min: 3 }, options)).toEqual(['Điện thoại cần ít nhất 3 ký tự'])
    expect(await errors('ab', { type: 'email' }, options)).toEqual(['Điện thoại không hợp lệ'])
  })
})
