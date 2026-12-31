// Which code the tests look at: for each component, every value of every control once, and all of the last values together.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { codeOf, definitions, propsOf, supports, type Definition, type Framework, type Values } from '../src/definitions.ts'

export function cases(definition: Definition, framework: Framework): Values[] {
  const single = definition.controls.flatMap((control) => control.values.filter((value) => supports(control, framework, value)).map((value) => ({ [control.id]: value })))
  const last = Object.fromEntries(definition.controls.map((control) => [control.id, control.values.at(-1)!]))
  return [{}, ...single, last]
}

/** Writes the code of every case as a file, and the props that belong to it. */
export function writeCases(folder: string) {
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  const props: Record<string, { framework: string; id: string; props: object }> = {}
  for (const definition of definitions) {
    for (const [framework, extension] of [['vue', 'vue'], ['react', 'tsx']] as const) {
      cases(definition, framework).forEach((values, index) => {
        const file = `${definition.id}-${index}.${extension}`
        writeFileSync(path.join(folder, file), codeOf(definition, framework, values))
        props[file] = { framework, id: definition.id, props: propsOf(definition, framework, values) }
      })
    }
  }
  writeFileSync(path.join(folder, 'cases.json'), JSON.stringify(props))
  return Object.keys(props).length
}
