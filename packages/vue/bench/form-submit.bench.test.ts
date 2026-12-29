import { mount } from '@vue/test-utils'
import path from 'node:path'
import { it } from 'vitest'
import { nextTick, reactive, ref } from 'vue'

// What one submit of an IForm costs with 10 to 1000 fields: the time from the submit to its event, the time until the page is idle again
// (every rule has answered and nothing more starts, also after the event), how long the page was
// blocked at most, and how many rules ran.
//   cd packages/vue && npx vitest run --config bench/vite.config.ts
// FORM_SRC measures another version, for example the source of an older commit unpacked beside `src`:
//   mkdir old-src && (cd ../.. && git archive <commit>:packages/vue src) | tar -x --strip-components=1 -C old-src
//   FORM_SRC=old-src npx vitest run --config bench/vite.config.ts
// FORM_CASE=text measures only the cases whose name contains the text.
// FORM_ENDLESS=no leaves out the cycles that a version before the limits never ends (2026.12.19 and older).
const { IForm, IFormItem } = await import(/* @vite-ignore */ path.resolve(import.meta.dirname, '..', process.env.FORM_SRC ?? 'src', 'index.ts'))

const SIZES = [10, 50, 100, 200, 500, 1000]
const ROUNDS = 40
type Values = Record<string, any>
type FormApi = { validate(names?: string[]): Promise<unknown> }
type Tools = { model: Values; form: () => FormApi; last: string }
type Case = { name: string; value?: (size: number) => unknown; sizes?: number[]; fields?: number; writes?: (tools: Tools) => void; rule: (tools: Tools, index: number) => (rule: unknown, value: unknown) => unknown; during?: (tools: Tools) => void; rounds?: number }

const rows = () => Array.from({ length: 50 }, (_, id) => ({ id, name: `row ${id}`, tags: ['a', 'b'] }))
const CASES: Case[] = [
  // The first field holds a list whose rows the page writes one by one while another check waits. `sizes` are rows here, and the time is
  // that of the writes alone.
  { name: 'rows written in place while a submit waits (ms of the writes)', sizes: [250, 500, 1000], fields: 2, value: (size) => Array.from({ length: size }, (_, id) => ({ id, name: `row ${id}` })), rule: (_, i) => () => i === 0 || new Promise((resolve) => setTimeout(resolve, 1)), writes: ({ model }) => model.f0.forEach((row: Values) => (row.name = 'new')), rounds: 5 },
  // The person types for two seconds, a key each 40 ms, in the last field while the rule of the first one takes 50 ms.
  { name: 'typing for 2 s during a rule of 50 ms', sizes: [2], rounds: 1, rule: (_, i) => () => i === 1 || new Promise((resolve) => setTimeout(resolve, 50)), during: ({ model, last }) => {
    const end = performance.now() + 2000
    const key = () => performance.now() < end && ((model[last] += 'x'), setTimeout(key, 40))
    key()
  } },
  { name: 'rules at once', rule: () => () => true },
  { name: 'rules with an await', rule: () => async () => void (await null) },
  { name: 'rules at once, a list of 50 rows in each field', value: rows, rule: () => () => true },
  { name: 'the first rule writes the last field', rule: ({ model, last }, i) => () => (i === 0 && (model[last] = 'written'), true) },
  { name: 'every rule writes the next field, after an await', rule: ({ model }, i) => async () => (await null, void (`f${i + 1}` in model && (model[`f${i + 1}`] = 'written'))) },
  { name: 'a changed field is validated while the submit waits', rule: () => async () => void (await null), during: ({ model, form }) => ((model.f0 = 'typed'), void form().validate(['f0']).catch(() => {})) },
  { name: 'every rule validates the last field, at once', rule: ({ form, last }, i) => () => (`f${i}` !== last && void form().validate([last]).catch(() => {}), true) },
  { name: 'every rule validates the last field, after an await', rule: ({ form, last }, i) => async () => (await null, void (`f${i}` !== last && form().validate([last]).catch(() => {}))) },
  { name: 'every second rule validates the next field, a list of 50 rows in each', value: rows, rounds: 5, rule: ({ form }, i) => async () => (await null, void (i % 2 === 0 && form().validate([`f${i + 1}`]).catch(() => {}))) },
  { name: 'one rule writes a new value each time (stopped)', value: (size) => (size ? 'text' : ''), rounds: 1, rule: ({ model }, i) => async () => (await null, void (i === 0 && (model.f0 = Math.random()))) },
  { name: 'the same, a list of 50 rows in each other field (stopped)', sizes: [100, 500], value: rows, rounds: 1, rule: ({ model }, i) => async () => (await null, void (i === 0 && (model.f0 = Math.random()))) },
  // The release has no end for these, so they do not run with FORM_ENDLESS=no.
  ...(process.env.FORM_ENDLESS === 'no'
    ? []
    : ([
        { name: 'every rule validates the whole form (stopped)', rounds: 2, rule: ({ form }) => async () => (await null, void form().validate().catch(() => {})) },
        { name: 'the same, a list of 50 rows in each field (stopped)', sizes: [10, 50, 100], value: rows, rounds: 1, rule: ({ form }) => async () => (await null, void form().validate().catch(() => {})) },
        { name: 'the same, and each rule writes a new value (stopped)', value: () => 0, rounds: 1, rule: ({ form, model }, i) => async () => (await null, model[`f${i}`]++, void form().validate().catch(() => {})) },
        { name: 'two rules validate each other, awaited (stopped)', rounds: 1, rule: ({ form }, i) => async () => (await null, void (i < 2 && (await form().validate([`f${1 - i}`]).catch(() => {})))) },
        { name: 'two rules validate each other (stopped)', rounds: 2, rule: ({ form }, i) => async () => (await null, void (i < 2 && form().validate([`f${1 - i}`]).catch(() => {}))) },
      ] satisfies Case[])),
]

/** A turn of the event loop: it comes when nothing blocks the page. */
const turn = () => new Promise<void>((resolve) => setImmediate(resolve))
const median = (list: number[]) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)]!

async function measure(one: Case, size: number) {
  const names = Array.from({ length: one.fields ?? size }, (_, i) => `f${i}`)
  const toEvent: number[] = []
  const toIdle: number[] = []
  let blocked = 0
  let calls = 0
  let event = ''
  const rounds = one.rounds ?? (size > 200 ? 8 : ROUNDS)
  const warm = rounds > 1 ? Math.min(3, rounds) : 0
  for (let round = 0; round < rounds + warm; round++) {
    calls = 0
    let open = 0
    let answeredAt = 0
    event = ''
    const model = reactive<Values>(Object.fromEntries(names.map((name) => [name, one.value?.(size) ?? 'text'])))
    const form = ref<FormApi>()
    const tools: Tools = { model, form: () => form.value!, last: names.at(-1)! }
    const fields = names.map((name, i) => {
      const rule = one.rule(tools, i)
      return { name, rules: [{ validator: (r: unknown, value: unknown) => {
        calls++
        const answer = rule(r, value)
        if (answer instanceof Promise) open++, void answer.then(() => open--)
        return answer
      } }] }
    })
    const w = mount(
      {
        components: { IForm, IFormItem },
        setup: () => ({ model, form, fields, end: (name: string) => ((event = name), (answeredAt = performance.now())) }),
        template: `<IForm ref="form" :model="model" @finish="end('finish')" @finish-failed="end('finishFailed')">
          <IFormItem v-for="field in fields" :key="field.name" :label="field.name" :name="field.name" :rules="field.rules"><span /></IFormItem>
        </IForm>`,
      },
      { attachTo: document.body },
    )
    let start = performance.now()
    w.find('form').element.dispatchEvent(new Event('submit', { cancelable: true }))
    one.during?.(tools)
    if (one.writes) {
      start = performance.now()
      one.writes(tools)
      answeredAt = performance.now()
    }
    const wrote = answeredAt
    let idle = start
    let longest = 0
    for (let before = -1; !event || open || before !== calls; ) {
      before = calls
      await turn()
      const now = performance.now()
      longest = Math.max(longest, now - idle)
      idle = now
    }
    // The first ones warm up.
    if (round >= warm) {
      toEvent.push((one.writes ? wrote : answeredAt) - start)
      blocked = Math.max(blocked, longest)
      toIdle.push((one.writes ? wrote : idle) - start)
    }
    await nextTick()
    w.unmount()
  }
  // The fastest one says most when the machine is busy with something else.
  return { event: Math.min(...toEvent), idle: Math.min(...toIdle), median: median(toIdle), blocked, calls, name: event }
}

it('one submit', async () => {
  // Line by line, so that a run that is stopped has said something.
  console.log('| Case | Size | ms to the event, fastest | ms until idle, fastest | ms until idle, median | ms blocked at most | Rule calls | Event |\n| --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const one of CASES.filter(({ name }) => name.includes(process.env.FORM_CASE ?? '')))
    for (const size of one.sizes ?? SIZES) {
      const { event, idle, median, blocked, calls, name } = await measure(one, size)
      console.log(`| ${one.name} | ${size} | ${event.toFixed(2)} | ${idle.toFixed(2)} | ${median.toFixed(2)} | ${blocked.toFixed(2)} | ${calls} | ${name} |`)
    }
}, 1_800_000)
