import { mount } from '@vue/test-utils'
import path from 'node:path'
import { it } from 'vitest'
import { nextTick, reactive, ref } from 'vue'

// What one submit of an IForm costs with 10 to 200 fields: the time from the submit to its event, and how many rules ran.
//   cd packages/vue && npx vitest run --config bench/vite.config.ts
// FORM_SRC measures another version, for example the source of an older commit unpacked beside `src`:
//   mkdir old-src && (cd ../.. && git archive <commit>:packages/vue src) | tar -x --strip-components=1 -C old-src
//   FORM_SRC=old-src npx vitest run --config bench/vite.config.ts
const { IForm, IFormItem } = await import(/* @vite-ignore */ path.resolve(import.meta.dirname, '..', process.env.FORM_SRC ?? 'src', 'index.ts'))

const SIZES = [10, 50, 100, 200]
const ROUNDS = 40
type Values = Record<string, any>
type FormApi = { validate(names?: string[]): Promise<unknown> }
type Tools = { model: Values; form: () => FormApi; last: string }
type Case = { name: string; value?: () => unknown; rule: (tools: Tools, index: number) => (rule: unknown, value: unknown) => unknown; during?: (tools: Tools) => void; rounds?: number }

const rows = () => Array.from({ length: 50 }, (_, id) => ({ id, name: `row ${id}`, tags: ['a', 'b'] }))
const CASES: Case[] = [
  { name: 'rules at once', rule: () => () => true },
  { name: 'rules with an await', rule: () => async () => void (await null) },
  { name: 'rules at once, a list of 50 rows in each field', value: rows, rule: () => () => true },
  { name: 'the first rule writes the last field', rule: ({ model, last }, i) => () => (i === 0 && (model[last] = 'written'), true) },
  { name: 'every rule writes the next field, after an await', rule: ({ model }, i) => async () => (await null, void (`f${i + 1}` in model && (model[`f${i + 1}`] = 'written'))) },
  { name: 'a changed field is validated while the submit waits', rule: () => async () => void (await null), during: ({ model, form }) => ((model.f0 = 'typed'), void form().validate(['f0']).catch(() => {})) },
  // Without an end at the older commit, so only the newer source can run it.
  ...(process.env.FORM_SRC ? [] : [{ name: 'every rule validates the whole form (stopped)', rounds: 5, rule: ({ form }: Tools) => async () => (await null, void form().validate().catch(() => {})) }]),
]

async function measure(one: Case, size: number) {
  const names = Array.from({ length: size }, (_, i) => `f${i}`)
  const times: number[] = []
  let calls = 0
  let event = ''
  const rounds = one.rounds ?? ROUNDS
  for (let round = 0; round < rounds + 3; round++) {
    calls = 0
    const model = reactive<Values>(Object.fromEntries(names.map((name) => [name, one.value?.() ?? 'text'])))
    const form = ref<FormApi>()
    const tools: Tools = { model, form: () => form.value!, last: names.at(-1)! }
    const fields = names.map((name, i) => {
      const rule = one.rule(tools, i)
      return { name, rules: [{ validator: (r: unknown, value: unknown) => (calls++, rule(r, value)) }] }
    })
    let done!: () => void
    const answered = new Promise<void>((resolve) => (done = resolve))
    const w = mount(
      {
        components: { IForm, IFormItem },
        setup: () => ({ model, form, fields, end: (name: string) => ((event = name), done()) }),
        template: `<IForm ref="form" :model="model" @finish="end('finish')" @finish-failed="end('finishFailed')">
          <IFormItem v-for="field in fields" :key="field.name" :label="field.name" :name="field.name" :rules="field.rules"><span /></IFormItem>
        </IForm>`,
      },
      { attachTo: document.body },
    )
    const start = performance.now()
    w.find('form').element.dispatchEvent(new Event('submit', { cancelable: true }))
    one.during?.(tools)
    await answered
    // The first ones warm up.
    if (round >= 3) times.push(performance.now() - start)
    await nextTick()
    w.unmount()
  }
  times.sort((a, b) => a - b)
  // The fastest one says most when the machine is busy with something else.
  return { median: times[Math.floor(times.length / 2)]!, fastest: times[0]!, calls, event }
}

it('one submit', async () => {
  const lines = ['| Case | Fields | ms, median | ms, fastest | Fastest, µs for each field | Rule calls | Event |', '| --- | --- | --- | --- | --- | --- | --- |']
  for (const one of CASES)
    for (const size of SIZES) {
      const { median, fastest, calls, event } = await measure(one, size)
      lines.push(`| ${one.name} | ${size} | ${median.toFixed(2)} | ${fastest.toFixed(2)} | ${((fastest * 1000) / size).toFixed(0)} | ${calls} | ${event} |`)
    }
  console.log(lines.join('\n'))
})
