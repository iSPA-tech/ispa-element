import { describe, expect, it } from 'vitest'
import { validateValue, type FormRule } from '../src/index.ts'

/*
 * What each kind of value gives under each kind of rule. The expectations come from packages/contracts/components/form.md
 * (rules follow async-validator, the texts of `ispa.form.*`) and from release 2026.12.10, the last one before a rule that only
 * says `required` was checked as a string. Cases under "unspecified" are in neither: they pin what happens today.
 */
type Options = NonNullable<Parameters<typeof validateValue>[2]>
const errors = async (value: unknown, rules: FormRule | FormRule[], options: Options = {}) => (await validateValue(value, ([] as FormRule[]).concat(rules), options)).errors

const LABEL = { label: 'Field' }
const filled: Array<[string, unknown]> = [
  ['a string', 'x'],
  ['a string of spaces', '  '],
  ['the number 0', 0],
  ['a negative number', -5],
  ['a positive number', 12.5],
  ['true', true],
  ['false', false],
  ['a list of one', ['a']],
  ['a list of many', [1, 2, 3]],
  ['an object', { id: 1 }],
  ['a valid date', new Date('2026-12-27T00:00:00Z')],
]
const empty: Array<[string, unknown]> = [
  ['an empty string', ''],
  ['an empty list', []],
  ['null', null],
  ['undefined', undefined],
]

describe('a rule that only says required asks for a value, not for a type', () => {
  describe.each<[string, Options]>([['with a label', LABEL], ['without a label', {}]])('%s', (_, options) => {
    it.each(filled)('%s passes', async (_name, value) => {
      expect(await errors(value, { required: true }, options)).toEqual([])
    })
    it.each(filled)('%s passes when the rule has a message', async (_name, value) => {
      expect(await errors(value, { required: true, message: 'Fill this in' }, options)).toEqual([])
    })
    it.each(empty)('%s fails', async (_name, value) => {
      expect(await errors(value, { required: true, message: 'Fill this in' }, options)).toEqual(['Fill this in'])
    })
  })

  it.each(empty)('%s fails with the text that names the label', async (_name, value) => {
    expect(await errors(value, { required: true }, LABEL)).toEqual(['Please enter Field'])
  })

  it.each([...filled, ...empty])('%s passes when the rule says required: false', async (_name, value) => {
    expect(await errors(value, { required: false }, LABEL)).toEqual([])
  })

  it.each(filled)('%s passes when the rule has a trigger too', async (_name, value) => {
    expect(await errors(value, { required: true, trigger: ['change', 'blur'] }, LABEL)).toEqual([])
  })
})

describe('required with a type checks both', () => {
  const day = new Date('2026-12-27T00:00:00Z')
  it.each<[string, NonNullable<FormRule['type']>, unknown, string[]]>([
    ['a string is a string', 'string', 'x', []],
    ['a number is not a string', 'string', 5, ['Wrong']],
    ['0 is a number', 'number', 0, []],
    ['a negative number is a number', 'number', -1, []],
    ['digits in a string are not a number', 'number', '5', ['Wrong']],
    ['an empty string is a missing number', 'number', '', ['Wrong']],
    ['a whole number is an integer', 'integer', 3, []],
    ['a fraction is not an integer', 'integer', 3.5, ['Wrong']],
    ['true is a boolean', 'boolean', true, []],
    ['false is a boolean', 'boolean', false, []],
    ['the string "true" is not a boolean', 'boolean', 'true', ['Wrong']],
    ['a list is an array', 'array', ['a'], []],
    ['an empty list is a missing array', 'array', [], ['Wrong']],
    ['a string is not an array', 'array', 'a', ['Wrong']],
    ['an object is an object', 'object', { id: 1 }, []],
    ['a list is not an object', 'object', ['a'], ['Wrong']],
    ['a date is a date', 'date', day, []],
    ['an invalid date is not a date', 'date', new Date('nonsense'), ['Wrong']],
  ])('%s', async (_name, type, value, expected) => {
    // One text for every failure of the rule: which of the checks failed first is not the subject here.
    expect([...new Set(await errors(value, { required: true, type, message: 'Wrong' }, LABEL))]).toEqual(expected)
    expect([...new Set(await errors(value, { required: true, type, message: 'Wrong' }))]).toEqual(expected)
  })

  it('a type without required lets an empty value pass', async () => {
    for (const type of ['string', 'number', 'date', 'array', 'boolean'] as const) expect(await errors(undefined, { type }, LABEL)).toEqual([])
    expect(await errors('', { type: 'number' }, LABEL)).toEqual([])
  })

  it('the size of a number and of a list is checked as such', async () => {
    const percent: FormRule = { type: 'number', min: 0, max: 100 }
    expect(await errors(0, percent, LABEL)).toEqual([])
    expect(await errors(100, percent, LABEL)).toEqual([])
    expect(await errors(-1, percent, LABEL)).toEqual(['Field must be between 0 and 100'])
    expect(await errors([], { type: 'array', min: 1 }, LABEL)).toEqual(['Field cannot be less than 1 in length'])
    expect(await errors([1], { type: 'array', min: 1 }, LABEL)).toEqual([])
  })

  it('whitespace: true refuses a string of spaces', async () => {
    expect(await errors('   ', { required: true, whitespace: true }, LABEL)).toEqual(['Field cannot be empty'])
    expect(await errors(' a ', { required: true, whitespace: true }, LABEL)).toEqual([])
  })
})

describe('a validator of the page', () => {
  it.each(filled)('gets %s as it is', async (_name, value) => {
    const seen: unknown[] = []
    expect(await errors(value, { required: true, validator: (_rule, given) => (seen.push(given), true) }, LABEL)).toEqual([])
    expect(seen).toHaveLength(1)
    expect(seen[0]).toBe(value)
  })

  it('answers at once', async () => {
    const even: FormRule = { validator: (_rule, value) => (value as number) % 2 === 0, message: '${label} must be even' }
    expect(await errors(4, even, LABEL)).toEqual([])
    expect(await errors(3, even, LABEL)).toEqual(['Field must be even'])
  })

  it('answers later, through a promise or the callback', async () => {
    const wait = () => new Promise((resolve) => setTimeout(resolve, 5))
    const promise: FormRule = { validator: async (_rule, value) => { await wait(); if (value === 7) throw new Error('7 is in use') } }
    expect(await errors(8, promise, LABEL)).toEqual([])
    expect(await errors(7, promise, LABEL)).toEqual(['7 is in use'])
    const callback: FormRule = { validator: (_rule, value, done) => void setTimeout(() => done(value === 7 ? '7 is in use' : undefined), 5) }
    expect(await errors(8, callback, LABEL)).toEqual([])
    expect(await errors(7, callback, LABEL)).toEqual(['7 is in use'])
  })
})

describe('several rules on one field', () => {
  const rules: FormRule[] = [{ required: true }, { type: 'number', min: 1 }, { validator: (_rule, value) => value !== 13, message: 'Not 13' }]

  it('a number that fits them all passes', async () => {
    expect(await errors(5, rules, LABEL)).toEqual([])
  })
  it('each failed rule gives its message, in order', async () => {
    expect(await errors(0, rules, LABEL)).toEqual(['Field cannot be less than 1'])
    expect(await errors(undefined, rules, LABEL)).toEqual(['Please enter Field'])
    expect(await errors(-2, [{ type: 'number', min: 1 }, { type: 'number', min: 0, message: 'Below zero' }], LABEL)).toEqual(['Field cannot be less than 1', 'Below zero'])
  })
  it('validateFirst stops at the first failed rule', async () => {
    let ran = 0
    const counted: FormRule[] = [{ required: true }, { validator: () => (ran++, false), message: 'Second' }]
    expect(await errors('', counted, { ...LABEL, validateFirst: true })).toEqual(['Please enter Field'])
    expect(ran).toBe(0)
    expect(await errors(0, counted, { ...LABEL, validateFirst: true })).toEqual(['Second'])
  })
  it('a warning is not an error', async () => {
    expect(await validateValue(500, [{ required: true }, { type: 'number', max: 100, message: 'High', warningOnly: true }], LABEL)).toEqual({ errors: [], warnings: ['High'] })
  })
})

describe('texts in the language of the page', () => {
  const vi = { label: 'Giá', messages: { required: 'Vui lòng nhập ${label}', 'number-min': '${label} không được nhỏ hơn ${min}', number: '${label} phải là số' } }
  it('the required text and the text of a type', async () => {
    expect(await errors(undefined, { required: true }, vi)).toEqual(['Vui lòng nhập Giá'])
    expect(await errors(0, { required: true }, vi)).toEqual([])
    expect(await errors(0, { required: true, type: 'number', min: 1 }, vi)).toEqual(['Giá không được nhỏ hơn 1'])
    expect(await errors('x', { type: 'number' }, vi)).toEqual(['Giá phải là số'])
  })
})

/*
 * Unspecified: the contract does not say what should happen. Release 2026.12.10 did the same, apart from the word "field" where the
 * label is now. A decision to change one of these changes its line here.
 */
describe('unspecified, as it is today', () => {
  it('a rule that only says required accepts an invalid date and NaN', async () => {
    expect(await errors(new Date('nonsense'), { required: true }, LABEL)).toEqual([])
    expect(await errors(Number.NaN, { required: true }, LABEL)).toEqual([])
  })
  it('a rule that says required and whitespace checks a number as a string', async () => {
    expect(await errors(5, { required: true, whitespace: true }, LABEL)).toEqual(['Field is not a string'])
  })
  it('a rule with min and no type checks a number as a string', async () => {
    expect(await errors(5, { required: true, min: 1 }, LABEL)).toEqual(['Field is not a string'])
  })
  it('a missing value of a required number gives two messages for null and one for undefined', async () => {
    expect(await errors(null, { required: true, type: 'number' }, LABEL)).toEqual(['Please enter Field', 'Field is not a number'])
    expect(await errors(undefined, { required: true, type: 'number' }, LABEL)).toEqual(['Please enter Field'])
  })
  // `fields` and `defaultField` are async-validator's own rules for the inside of a value; form.md does not list them. In a form each
  // nested value has its own item with a name path, see packages/vue/test/form-rules.test.ts.
  it('fields: a key that only says required accepts a string and refuses a number', async () => {
    const rule: FormRule = { type: 'object', required: true, fields: { city: { required: true }, floor: { required: true } } }
    expect(await errors({ city: 'Hue', floor: 'two' }, rule, LABEL)).toEqual([])
    expect(await errors({ city: 'Hue', floor: 2 }, rule, LABEL)).toEqual(['Field.floor is not a string'])
  })
  it('fields and defaultField with a type check that type', async () => {
    expect(await errors({ floor: 2 }, { type: 'object', fields: { floor: { type: 'number', required: true } } }, LABEL)).toEqual([])
    expect(await errors([1, 2], { type: 'array', defaultField: { type: 'number' } }, LABEL)).toEqual([])
    expect(await errors([1, 'b'], { type: 'array', defaultField: { type: 'number' } }, LABEL)).toEqual(['Field.1 is not a number'])
  })
})
