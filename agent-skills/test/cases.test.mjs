// One test for each case the skill has to answer (goal v4.3, M5). Behaviour that is still changing is not fixed here.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lookup, project, put, version } from './helpers.mjs'

const root = project({ adapters: { vue: version, react: version }, blade: version })
const ok = (...args) => {
  const result = lookup(root, ...args)
  assert.equal(result.code, 0, result.err + result.out)
  return result.out
}
const check = (path, text) => { put(root, path, text); return lookup(root, 'check', path) }

test('case: a component is found by the need', () => {
  assert.match(ok('find', 'ask before a record is deleted', '--adapter', 'vue'), /^ {2}popconfirm:/m)
})

test('case: a long type is printed whole, with the way to import it', () => {
  const out = ok('type', 'TableColumn', '--adapter', 'vue')
  assert.match(out, /TableColumn/)
  assert.match(out, /dataIndex/)
  assert.match(out, /sorter/)
})

test('case: the same prop name with another default is a difference between adapters', () => {
  const out = ok('map', 'popover', 'trigger', '--from', 'vue', '--to', 'react')
  assert.match(out, /^trigger \[.*\] -> trigger \(prop\), partial/m)
  assert.match(out, /Left out, the pointer opens it/)
})

test('case: an API that does not exist is an error in a file and unknown in a mapping', () => {
  const { code, out } = check('invented.vue', "<script setup>\nimport { IButton } from '@ispa-tech/element-vue'\n</script>\n<template><IButton glow-colour=\"red\">Save</IButton></template>\n")
  assert.equal(code, 1, out)
  assert.match(out, / ERROR <IButton> has no prop "glow-colour"/)
  assert.match(ok('map', 'popover', 'glowColour', '--from', 'vue', '--to', 'react'), /^unknown: .*no row for "glowColour"/m)
})

test('case: a component that an adapter does not have is said to be missing, also when another adapter is mapped', () => {
  assert.match(ok('show', 'auto-complete', '--adapter', 'react'), /MISSING: react does not have auto-complete .*Do not write it/)
  assert.match(ok('map', 'auto-complete', '--from', 'vue', '--to', 'react'), /^unknown: the registry has no mapping of auto-complete for react/m)
})

test('case: an error from the server leads to the tested pattern, in both languages', () => {
  for (const need of ['show validation errors from the server', 'lỗi từ máy chủ trả về form'])
    assert.match(ok('pattern', need, '--adapter', 'vue'), /^ {2}server-errors \[/m, need)
  assert.match(ok('pattern', 'server-errors', '--adapter', 'react'), /422/)
})

test('case: what a date picker gives back is not taken from another adapter', () => {
  assert.match(ok('mistakes', 'date-picker', '--adapter', 'vue'), /vue-date-kind/)
  assert.match(ok('mistakes', 'date-picker', '--adapter', 'react'), /react-date-as-text/)
})

test('case: pagination names the page differently in Vue and React, and pages of a server have a pattern', () => {
  assert.match(ok('map', 'pagination', 'modelValue', '--from', 'vue', '--to', 'react'), /^modelValue \[The page\] -> current \(prop\), renamed/m)
  assert.match(ok('pattern', 'phân trang phía máy chủ', '--adapter', 'react'), /^ {2}server-pagination \[/m)
})

test('case: common wrong usage is recognised, with the right spelling', () => {
  const { out } = check('look.vue', "<script setup>\nimport { IButton } from '@ispa-tech/element-vue'\n</script>\n<template><IButton type=\"primary\">Save</IButton></template>\n")
  assert.match(out, /type is not the look; use variant \[type-is-not-the-look\]/)
  assert.match(ok('mistakes', 'type-is-not-the-look'), /variant/)
})

test('check: a Blade tag may hand its attribute bag on, and what the bag holds is not judged', () => {
  const { code, out } = check('bag.blade.php', "<x-ispa::button :attributes=\"$attributes->merge(['data-a' => 1])\">Save</x-ispa::button>\n")
  assert.equal(code, 0, out)
  assert.match(out, / UNKNOWN <x-ispa::button> attributes from :attributes="\$attributes->merge\(.*: not checked/)
})
