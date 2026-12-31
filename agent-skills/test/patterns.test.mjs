// The patterns that the skill offers: the index follows the front matter, and every name in them exists.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildIndex, match, TESTED_WITH } from '../shared/scripts/patterns.mjs'
import { current, lookup, project, put, repo, version } from './helpers.mjs'

const folder = join(repo, 'agent-skills/shared/patterns')
const index = JSON.parse(readFileSync(join(repo, 'agent-skills/shared/data/patterns.json'), 'utf8'))
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const sources = (id, adapter) => index.patterns.find((p) => p.id === id).adapters[adapter].files.map((f) => readFileSync(join(folder, id, f), 'utf8')).join('\n')
const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
const each = () => index.patterns.flatMap((p) => Object.entries(p.adapters).map(([adapter, entry]) => ({ id: p.id, adapter, ...entry })))

test('the committed index is what the front matter says', () => assert.deepEqual(index, buildIndex()))

test('the example project installs the number the patterns say they were tested with', () => {
  const example = json(join(repo, 'examples/patterns/package.json')).dependencies
  for (const adapter of ['vue', 'react']) assert.equal(example[`@ispa-tech/element-${adapter}`], TESTED_WITH)
  assert.equal(json(join(repo, 'examples/patterns/composer.json')).require['ispa-tech/element-blade'], TESTED_WITH)
})

test('every listed component is what the source uses and what the registry has for that adapter', () => {
  for (const { id, adapter, components } of each()) {
    const source = sources(id, adapter)
    const used = adapter === 'blade'
      ? [...source.matchAll(/<x-ispa::([a-z-]+)/g)].map((m) => m[1])
      : [...source.matchAll(/import \{([^}]*)\} from '@ispa-tech\/element-(\w+)'/g)].flatMap(([, names, from]) => {
          assert.equal(from, adapter, `${id}: imports ${from}`)
          return names.split(',').map((n) => n.trim()).filter((n) => n && !n.startsWith('type ')).map((n) => kebab(n.slice(1)))
        })
    assert.deepEqual([...new Set(used)].sort(), components, `${id} ${adapter}`)
    for (const name of components) assert.ok(json(join(current, 'registry', adapter, `${name}.json`)), `${id} ${adapter} ${name}`)
  }
})

test('a pattern imports only the adapter, its framework and nothing of its own, and has no custom CSS', () => {
  for (const { id, adapter } of each()) {
    const source = sources(id, adapter)
    assert.doesNotMatch(source, /<style|style="|style=\{/, `${id} ${adapter}`)
    for (const [, from] of source.matchAll(/\bfrom '([^']+)'/g)) assert.ok([`@ispa-tech/element-${adapter}`, adapter].includes(from), `${id} ${adapter}: ${from}`)
  }
})

test('`check` finds no error and no warning in any pattern file', () => {
  const root = project({ adapters: { vue: version, react: version }, blade: version })
  // The stand-in packages of the tests export a few names only: these export what the registry has.
  for (const adapter of ['vue', 'react']) {
    const names = json(join(current, 'registry/index.json')).components.map((c) => `I${c.name.replace(/(^|-)([a-z])/g, (_, __, l) => l.toUpperCase())}`)
    put(root, `node_modules/@ispa-tech/element-${adapter}/dist/index.d.ts`, `export { ${names.join(', ')}, type ITableColumn, type TableColumn } from './components';\n`)
  }
  for (const { id, adapter, files } of each()) for (const file of files) {
    const out = lookup(root, 'check', join(folder, id, file), '--adapter', adapter, '--scan')
    // The summary of the file says how many; `project` lines are about the empty test project, not about the file.
    assert.match(out.out, /: \d+ component tags checked[^\n]*; 0 errors, 0 warnings/, `${id} ${adapter}\n${out.out}`)
  }
})

test('every folder has a pattern.md with behaviour, accessibility and common mistakes', () => {
  for (const id of readdirSync(folder)) {
    const text = readFileSync(join(folder, id, 'pattern.md'), 'utf8')
    for (const head of ['## Dependencies', '## Behaviour', '## Accessibility', '## Common mistakes']) assert.ok(text.includes(head), `${id}: ${head}`)
  }
})

test('a need in English or Vietnamese finds its pattern', () => {
  const needs = {
    login: 'login', 'sign in form': 'login', 'đăng nhập': 'login', crud: 'create-edit-dialog', 'unsaved changes': 'create-edit-dialog',
    'server-validation': 'server-errors', 'lỗi 422 từ máy chủ': 'server-errors', 'confirm delete': 'confirm-delete', 'xác nhận xoá': 'confirm-delete',
    'phân trang': 'server-pagination', 'tìm kiếm và lọc': 'search-filters-url', 'async select': 'remote-select', 'bulk actions': 'bulk-selection',
    'chon nhieu dong': 'bulk-selection', 'empty state': 'list-states', 'status badge': 'status-badge', 'chọn khoảng ngày': 'date-range-filter',
    'tải tệp lên': 'file-upload',
    'responsive table': 'responsive-table', 'bảng trên điện thoại': 'responsive-table', 'table as cards': 'responsive-table',
    'inline edit': 'editable-cell', 'sửa trực tiếp trong bảng': 'editable-cell',
    'dependent select': 'cascading-select', 'chọn tỉnh thành quận huyện': 'cascading-select',
    wizard: 'multi-step-form', 'form nhiều bước': 'multi-step-form',
    'leave page warning': 'unsaved-changes', 'cảnh báo rời trang': 'unsaved-changes',
    'activity log': 'audit-history', 'lịch sử thay đổi': 'audit-history',
    'dashboard statistics': 'dashboard-statistics', 'thống kê tổng quan': 'dashboard-statistics',
    'roles and permissions': 'permissions-matrix', 'phân quyền theo vai trò': 'permissions-matrix',
    'repeatable fields': 'form-array', 'thêm xoá dòng trong form': 'form-array',
    'date validation': 'date-validation', 'ngày không hợp lệ': 'date-validation',
    'master detail': 'record-detail', 'xem chi tiết bản ghi': 'record-detail',
    'sidebar navigation': 'responsive-admin-page', 'bố cục trang quản trị': 'responsive-admin-page',
  }
  // The situations of a release, in English and in Vietnamese with and without diacritics.
  Object.assign(needs, {
    'gửi hai lần': 'send-once', 'gui hai lan': 'send-once', 'double submit': 'send-once',
    'old input': 'same-field-names', 'same field name': 'same-field-names', 'trùng tên field': 'same-field-names', 'trung ten field': 'same-field-names',
    'validation error': 'server-errors', 'lỗi validate': 'server-errors', 'loi validate': 'server-errors',
    'server search': 'remote-select', 'tìm kiếm server': 'remote-select', 'tim kiem server': 'remote-select', 'chọn nhầm': 'remote-select', 'chon nham': 'remote-select',
    'invalid date': 'date-validation', 'ngay khong hop le': 'date-validation',
    'range draft at submit': 'range-draft', 'khoảng ngày đang chọn dở': 'range-draft',
    'table action': 'table-cell', 'component trong ô bảng': 'table-cell',
    'edit dialog': 'create-edit-dialog', 'thêm sửa bản ghi': 'create-edit-dialog',
    'focus after reload': 'focus-after-reload', 'focus sau khi tai lai trang': 'focus-after-reload',
    'number input': 'number-limits', 'giới hạn số': 'number-limits',
  })
  for (const [need, id] of Object.entries(needs)) assert.equal(match(need, index).fits[0]?.id, id, need)
})

test('"old data" names each of the three situations that send or offer it', () => {
  for (const need of ['dữ liệu cũ', 'du lieu cu']) assert.deepEqual(match(need, index).fits.map((p) => p.id), ['date-validation', 'remote-select', 'same-field-names'], need)
})

test('a guide is text only, and `find` points to it', () => {
  const root = project()
  assert.match(lookup(root, 'pattern', 'send-once', '--adapter', 'blade').out, /^send-once: [\s\S]*## Common mistakes/)
  assert.match(lookup(root, 'find', 'gửi hai lần', '--adapter', 'vue').out, /pattern: send-once/)
})

test('a need without a pattern gets no confident answer', () => {
  for (const need of ['kanban board', 'video player', 'biểu đồ doanh thu', 'qr code scanner']) assert.deepEqual(match(need, index).fits, [], need)
})

test('the command lists, explains, finds and prints source only when an adapter is asked for', () => {
  const root = project({ contracts: null })
  const list = lookup(root, 'pattern')
  assert.equal(list.code, 0, list.err)
  for (const p of index.patterns) assert.match(list.out, Object.keys(p.adapters).length ? new RegExp(`  ${p.id} \\[`) : new RegExp(`^guides: .*\\b${p.id}\\b`, 'm'), p.id)
  assert.ok(list.out.length < 2500, `${list.out.length} bytes`)
  const about = lookup(root, 'pattern', 'login').out
  assert.match(about, /## Common mistakes/)
  assert.doesNotMatch(about, /<script|import \{/)
  assert.match(lookup(root, 'pattern', 'login', '--adapter', 'vue').out, /--- vue\/LoginForm\.vue\n<script setup/)
  assert.match(lookup(root, 'pattern', 'xác', 'nhận', 'xóa').out, /confirm-delete/)
  assert.match(lookup(root, 'pattern', 'date-validation', '--adapter', 'react').out, /NOT AVAILABLE for react\..*no form component/)
  assert.match(lookup(root, 'pattern', 'login', '--adapter', 'svelte').out, /NOT AVAILABLE for svelte\. No svelte version/)
  assert.match(lookup(root, 'pattern', 'kanban', 'board').out, /^NO PATTERN/)
})

test('another installed number is said before the source', () => {
  const root = project({ adapters: { vue: '2026.12.21' }, contracts: null })
  assert.match(lookup(root, 'pattern', 'login', '--adapter', 'vue').out, /^WARNING: vue 2026\.12\.21 is installed/)
})
