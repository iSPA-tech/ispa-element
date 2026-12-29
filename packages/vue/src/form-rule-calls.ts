import { cloneValue, type FormRule } from '@ispa-tech/element-core'
import type { RuleCalls } from './form-context'

type Call = (this: unknown, ...args: unknown[]) => unknown
type Rule = Record<string, unknown> & { validator?: Call; asyncValidator?: Call; transform?: Call; fields?: Record<string, unknown>; defaultField?: unknown }
type Source = Record<PropertyKey, unknown>

/**
 * A copy of the object that holds the value, made when the function looks at it: a list of 1000 rows is the source of 1000 calls, and hardly
 * any function reads it. `value` is what the function got, so it finds the same object under its name.
 */
function copyOnUse(source: unknown, checked: unknown, value: unknown): unknown {
  if (!source || typeof source !== 'object' || (!Array.isArray(source) && Object.getPrototypeOf(source) !== Object.prototype)) return source
  const copy = (Array.isArray(source) ? [] : {}) as Source
  let made = false
  const use = <A extends unknown[], R>(act: (target: Source, ...args: A) => R) => (_: Source, ...args: A): R => {
    if (!made) {
      made = true
      for (const [key, one] of Object.entries(source)) copy[key] = Object.is(one, checked) ? value : cloneValue(one)
    }
    return act(copy, ...args)
  }
  return new Proxy(copy, {
    get: use(Reflect.get), set: use(Reflect.set), has: use(Reflect.has), ownKeys: use(Reflect.ownKeys), deleteProperty: use(Reflect.deleteProperty),
    defineProperty: use(Reflect.defineProperty), getOwnPropertyDescriptor: use(Reflect.getOwnPropertyDescriptor),
  })
}

/**
 * The rule as a submit runs it. Each of its functions, also those inside `fields` and `defaultField`, gets a value of its own. So nothing that one
 * changes reaches another rule, and all of them judge the value that `finish` hands over. A `transform` still decides what its own rule judges.
 * `known`: the rules met so far, because a rule for a tree contains itself.
 */
export function forSubmit(rule: FormRule, { before, after }: RuleCalls): FormRule {
  const known = new Map<object, Rule>()
  function call(act: Call, self: unknown, args: unknown[]) {
    before()
    try {
      return act.apply(self, args)
    } finally {
      after()
    }
  }
  function own(one: unknown): unknown {
    if (Array.isArray(one)) return one.map(own)
    if (!one || typeof one !== 'object') return one
    const met = known.get(one)
    if (met) return met
    const given = one as Rule
    const { validator, asyncValidator, transform, fields, defaultField } = given
    if (!validator && !asyncValidator && !transform && !fields && !defaultField) return one
    const copy: Rule = { ...given }
    known.set(one, copy)
    // Arguments: the rule, the value, the callback, the source and the options.
    const apart = (act: Call): Call => function (this: unknown, inner, checked, callback, source, ...rest) {
      const value = cloneValue(checked)
      // At the top of a rule that is the object of the page, on which a validator can keep something.
      return call(act, this, [inner === copy ? given : inner, value, callback, copyOnUse(source, checked, value), ...rest])
    }
    if (validator) copy.validator = apart(validator)
    if (asyncValidator) copy.asyncValidator = apart(asyncValidator)
    if (transform) copy.transform = function (this: unknown, checked) {
      return call(transform, this, [cloneValue(checked)])
    }
    if (fields && typeof fields === 'object') copy.fields = Object.fromEntries(Object.entries(fields).map(([key, inner]) => [key, own(inner)]))
    if (defaultField) copy.defaultField = own(defaultField)
    return copy
  }
  return own(rule) as FormRule
}
