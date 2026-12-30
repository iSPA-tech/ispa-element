#!/usr/bin/env node
/*
 * Writes what the Flutter and the React Native package take from the web packages, so that there is one source:
 *
 *   node scripts/native.mjs           write the generated files
 *   node scripts/native.mjs --check   fail when one of them is out of date, or when a text of a component is not the one of its contract
 *
 * From packages/tokens/tokens.css: the colours of both themes, the durations and the curves. From packages/core: the status icons, and calls
 * of the logic with their results, which the Dart port has to give too. From the Vietnamese catalogue of packages/blade: the Vietnamese texts.
 */
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import * as core from '../packages/core/src/index.ts'
import { listContracts } from '../packages/contracts/src/index.ts'

const root = path.resolve(import.meta.dirname, '..')
const tailwind = createRequire(path.join(root, 'packages/css/package.json'))('tailwindcss/colors')
const palette = tailwind.default ?? tailwind

/* ---------- the tokens ---------- */

const css = readFileSync(path.join(root, 'packages/tokens/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
/** The declarations directly in the block that starts at `selector`. */
function block(selector) {
  const from = css.indexOf('{', css.indexOf(selector)) + 1
  if (!from) throw new Error(`tokens.css has no ${selector}`)
  let depth = 1
  let own = ''
  for (let i = from; depth; i++) {
    if (css[i] === '{') depth++
    else if (css[i] === '}') depth--
    else if (depth === 1) own += css[i]
  }
  return Object.fromEntries([...own.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]))
}
const light = block('@theme static')
const themes = { light, dark: { ...light, ...block('[data-theme="dark"]') } }
const motions = { standard: light, expressive: { ...light, ...block('[data-motion="expressive"] {') } }

const read = (tokens, name) => {
  const value = tokens[name]
  if (value === undefined) throw new Error(`tokens.css has no ${name}`)
  const ref = /^var\((--[\w-]+)\)$/.exec(value)?.[1]
  return ref ? read(tokens, ref) : value
}
const byte = (n) => Math.round(Math.min(1, Math.max(0, n)) * 255)
/** `[r, g, b, a]`, each 0 to 255. */
function rgba(value) {
  const hex = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(value)?.[1]
  if (hex) return [...(hex.length === 3 ? [...hex].map((c) => c + c) : hex.match(/../g)).map((c) => parseInt(c, 16)), 255]
  const rgb = /^rgb\((\d+) (\d+) (\d+)(?: \/ (\d*\.?\d+))?\)$/.exec(value)
  if (rgb) return [...rgb.slice(1, 4).map(Number), byte(Number(rgb[4] ?? 1))]
  const lch = /^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/.exec(value)
  if (!lch) throw new Error(`Not a colour this script reads: ${value}`)
  const [l, c, h] = [Number(lch[1]) / 100, Number(lch[2]), (Number(lch[3]) * Math.PI) / 180]
  const [a, b] = [c * Math.cos(h), c * Math.sin(h)]
  const [x, y, z] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((n) => n ** 3)
  const linear = [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z]
  return [...linear.map((n) => byte(n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055)), 255]
}

const COLORS = [
  'bg', 'surface', 'surface-hover', 'surface-sunken', 'avatar', 'border', 'border-strong', 'ink', 'ink-muted', 'ink-faint',
  'primary', 'primary-hover', 'primary-ink', 'primary-soft', 'on-primary', 'focus',
  ...['success', 'warning', 'danger', 'info'].flatMap((tone) => [tone, `${tone}-soft`, `${tone}-ink`]),
  'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-other', 'chart-grid', 'chart-axis', 'band-ok', 'band-wait', 'shade', 'shade-strong',
]
const DURATIONS = ['instant', 'fast', 'base', 'slow', 'slower', 'slowest']
const CURVES = ['standard', 'smooth', 'spring', 'selection']
const camel = (name) => name.replace(/-(\w)/g, (_, c) => c.toUpperCase())
const colorsOf = (tokens) => Object.fromEntries(COLORS.map((name) => [camel(name), rgba(read(tokens, `--color-${name}`))]))
const scaleOf = (name) => Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((step) => [step, rgba(light[`--color-${name}-${step}`])]))
const motionOf = (tokens) => ({
  durations: Object.fromEntries(DURATIONS.map((name) => [name, parseInt(read(tokens, `--transition-duration-${name}`), 10)])),
  curves: Object.fromEntries(CURVES.map((name) => [name, /^cubic-bezier\((.+)\)$/.exec(read(tokens, `--ease-${name}`))[1].split(',').map(Number)])),
})

/** The palette names of a tag, read from its recipe: the fill, the text and the edge in both themes. */
const toneColor = (classes, kind, dark) => {
  const found = new RegExp(`(?:^| )${dark ? 'dark:' : ''}${kind}-([a-z]+)-(\\d+)(?:/(\\d+))?(?= |$)`).exec(classes)
  const [r, g, b] = rgba(palette[found[1]][found[2]])
  return [r, g, b, found[3] ? byte(Number(found[3]) / 100) : 255]
}
const tagTones = Object.fromEntries(
  Object.entries(core.tagRecipe.variants.tone)
    .filter(([, classes]) => / dark:/.test(classes))
    .map(([name, classes]) => [name, Object.fromEntries([['light', false], ['dark', true]].map(([theme, dark]) => [theme, ['bg', 'text', 'border'].map((kind) => toneColor(classes, kind, dark))]))]),
)

/* ---------- Dart and TypeScript ---------- */

const hexOf = (list) => list.map((n) => n.toString(16).padStart(2, '0')).join('')
const dart = ([r, g, b, a]) => `Color(0x${hexOf([a, r, g, b]).toUpperCase()})`
const ts = ([r, g, b, a]) => `'#${hexOf(a === 255 ? [r, g, b] : [r, g, b, a])}'`
const lines = (list, indent = '  ') => list.map((line) => `${indent}${line}`).join('\n')
const NOTE = 'Generated by scripts/native.mjs from packages/tokens/tokens.css. Do not edit.'

const fields = COLORS.map(camel)
const dartMotion = (motion) =>
  `IspaMotion(\n${lines([...Object.entries(motion.durations).map(([k, ms]) => `${k}: Duration(milliseconds: ${ms}),`), ...Object.entries(motion.curves).map(([k, c]) => `${k}Curve: Cubic(${c.join(', ')}),`)], '    ')}\n  )`
const dartFile = `// ${NOTE}
// dart format off

import 'dart:ui' show Color;

import 'package:flutter/animation.dart' show Cubic, Curve;

/// The colours of a theme. The names are those of the web tokens (\`--color-ink-muted\` is [inkMuted]).
class IspaColors {
  const IspaColors({
${lines(fields.map((f) => `required this.${f},`), '    ')}
  });

  /// The light theme.
  static const light = IspaColors(
${lines(Object.entries(colorsOf(themes.light)).map(([k, v]) => `${k}: ${dart(v)},`), '    ')}
  );

  /// The dark theme.
  static const dark = IspaColors(
${lines(Object.entries(colorsOf(themes.dark)).map(([k, v]) => `${k}: ${dart(v)},`), '    ')}
  );

${lines(fields.map((f) => `final Color ${f};`))}

  IspaColors copyWith({
${lines(fields.map((f) => `Color? ${f},`), '    ')}
  }) =>
      IspaColors(
${lines(fields.map((f) => `${f}: ${f} ?? this.${f},`), '        ')}
      );

  /// The colours between two themes, for a theme that changes smoothly.
  static IspaColors lerp(IspaColors a, IspaColors b, double t) => IspaColors(
${lines(fields.map((f) => `${f}: Color.lerp(a.${f}, b.${f}, t)!,`), '        ')}
      );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is IspaColors &&
${lines(fields.map((f, i) => `other.${f} == ${f}${i === fields.length - 1 ? ';' : ' &&'}`), '          ')}

  @override
  int get hashCode => Object.hashAll([${fields.join(', ')}]);
}

/// The durations and curves of the tokens.
class IspaMotion {
  const IspaMotion({
${lines([...DURATIONS, ...CURVES.map((c) => `${c}Curve`)].map((f) => `required this.${f},`), '    ')}
  });

  static const standard = ${dartMotion(motionOf(motions.standard))};

  /// Longer durations and a selection that springs.
  static const expressive = ${dartMotion(motionOf(motions.expressive))};

${lines([...DURATIONS.map((f) => `final Duration ${f};`), ...CURVES.map((f) => `final Curve ${f}Curve;`)])}
}

/// The brand colour in its steps.
abstract final class IspaBrand {
${lines(Object.entries(scaleOf('brand')).map(([k, v]) => `static const s${k} = ${dart(v)};`))}
}

/// The neutral colour in its steps.
abstract final class IspaBase {
${lines(Object.entries(scaleOf('base')).map(([k, v]) => `static const s${k} = ${dart(v)};`))}
}

/// The palette names of a tag: fill, text and edge in the light and in the dark theme.
const ispaTagTones = <String, ({(Color, Color, Color) light, (Color, Color, Color) dark})>{
${lines(Object.entries(tagTones).map(([k, v]) => `'${k}': (light: (${v.light.map(dart).join(', ')}), dark: (${v.dark.map(dart).join(', ')})),`))}
};

/// The icons of alert and toast, each one path for a 20 by 20 box with the even-odd rule.
const ispaStatusIcons = <String, String>{
${lines(Object.entries(core.STATUS_ICONS).map(([k, v]) => `'${k}': '${v}',`))}
};
const ispaCloseIcon = '${core.CLOSE_ICON}';
`

const object = (value) => `{ ${Object.entries(value).map(([k, v]) => `${/^\d/.test(k) ? k : k}: ${v}`).join(', ')} }`
const tsColors = (tokens) => `{\n${lines(Object.entries(colorsOf(tokens)).map(([k, v]) => `${k}: ${ts(v)},`))}\n}`
const tsMotion = (motion) => object({ ...motion.durations, ...Object.fromEntries(Object.entries(motion.curves).map(([k, c]) => [`${k}Curve`, `[${c.join(', ')}] as const`])) })
const tsFile = `// ${NOTE}

/** The colours of a theme. The names are those of the web tokens (\`--color-ink-muted\` is \`inkMuted\`). */
export interface IspaColors {
${lines(fields.map((f) => `${f}: string`))}
}

export const lightColors: IspaColors = ${tsColors(themes.light)}

export const darkColors: IspaColors = ${tsColors(themes.dark)}

/** The durations in milliseconds and the curves as the four numbers of a cubic bezier. */
export const standardMotion = ${tsMotion(motionOf(motions.standard))}
/** Longer durations and a selection that springs. */
export const expressiveMotion = ${tsMotion(motionOf(motions.expressive))}

export const brand = ${object(Object.fromEntries(Object.entries(scaleOf('brand')).map(([k, v]) => [k, ts(v)])))} as const
export const base = ${object(Object.fromEntries(Object.entries(scaleOf('base')).map(([k, v]) => [k, ts(v)])))} as const

/** The palette names of a tag: fill, text and edge in both themes. */
export const tagTones: Record<string, { light: readonly [string, string, string]; dark: readonly [string, string, string] }> = {
${lines(Object.entries(tagTones).map(([k, v]) => `${k}: { light: [${v.light.map(ts).join(', ')}], dark: [${v.dark.map(ts).join(', ')}] },`))}
}
`

/* ---------- calls of the core with their results ---------- */

const day = (y, m, d, h = 0, mi = 0, s = 0) => new Date(y, m - 1, d, h, mi, s)
const LIMITS = { min: 0, max: 100, precision: null }
const TREE = [
  { key: 'a', title: 'A', children: [{ key: 'a1', title: 'A1' }, { key: 'a2', title: 'A2', disabled: true }, { key: 'a3', title: 'A3', children: [{ key: 'a31', title: 'A31' }, { key: 'a32', title: 'A32' }] }] },
  { key: 'b', title: 'B', children: [{ key: 'b1', title: 'B1' }] },
  { key: 'c', title: 'C' },
]
const CALLS = {
  addMonths: [[day(2026, 1, 31), 1], [day(2024, 2, 29), 12], [day(2026, 3, 15, 8, 30), -4], [day(2026, 12, 31), 2]],
  isoWeek: [[day(2026, 1, 1)], [day(2026, 12, 31)], [day(2027, 1, 3)], [day(2024, 12, 30)], [day(2026, 6, 15)]],
  quarterOf: [[day(2026, 1, 1)], [day(2026, 6, 30)], [day(2026, 12, 1)]],
  dayKey: [[day(2026, 2, 3)], [day(987, 11, 12)]],
  monthGrid: [[2026, 2, 1], [2026, 2, 0], [2024, 9, 1], [2026, 12, 6]],
  formatDate: ['YYYY-MM-DD', 'DD/MM/YYYY HH:mm', 'D/M/YY h:mm a', 'hh:mm:ss A', '[Q]Q YYYY', 'GGGG-[W]WW', 'H:m:s', 'MMMM D, YYYY', 'MMM D'].flatMap((format) => [
    [day(2026, 12, 5, 14, 7, 9), format, 'en-US'], [day(2027, 1, 1, 0, 0, 0), format, 'en-US'],
  ]),
  parseDate: [
    ['2026-12-05', 'YYYY-MM-DD'], ['05/12/2026 14:07', 'DD/MM/YYYY HH:mm'], ['2026-02-31', 'YYYY-MM-DD'], ['10:75', 'HH:mm'], ['12:05 am', 'hh:mm a'], ['12:05 PM', 'hh:mm A'],
    ['9:05', 'H:mm'], ['Q3 2026', '[Q]Q YYYY'], ['26.1.2', 'YY.M.D'], ['', 'YYYY-MM-DD'], ['2026-12', 'YYYY-MM'], ['2026', 'YYYY'], ['December 5', 'MMMM D'], ['5 dec 2026', 'D MMM YYYY'], ['DECEMBER 05, 2026 9:05 PM', 'MMMM DD, YYYY h:mm A'], ['5 Dez 2026', 'D MMM YYYY'], ['12 December', 'MM MMMM'], ['11 December', 'MM MMMM'], ['111 2026', 'DM YYYY'], ['3112 2026', 'DM YYYY'], [' 2026-12-05 ', 'YYYY-MM-DD'],
  ].map((args) => [...args, day(2026, 7, 8, 9, 10)]),
  countdownParts: [
    [183_845_000, 0, ['days', 'hours', 'minutes', 'seconds']], [183_845_000, 0, ['hours', 'minutes']], [1000, 2000, ['days', 'hours']], [NaN, 0, ['minutes']], [59_999, 0, ['seconds']], [86_400_000, 0, ['seconds', 'days']],
  ],
  toNumberValue: [[''], [null], ['12.5'], ['abc'], [7], [' 3 ']],
  fixNumber: [[1.005, 2], [0.1 + 0.2, 2], [-1.5, 0], [2.5, 0], [1234.5678, null], [1e-7, 3]],
  plainNumber: [[1, 2], [1.5, null], [1000000, null], [0.1, 3]],
  parseNumberText: [['-'], ['.'], ['-.5'], ['1.'], ['1,000'], [' 42 '], ['']],
  typedNumber: [['', LIMITS], ['5', LIMITS], ['101', LIMITS], ['1.239', { ...LIMITS, precision: 2 }], ['x', LIMITS]],
  settledNumber: [['', 4, LIMITS], ['500', 4, LIMITS], ['-5', 4, LIMITS], ['x', 4, LIMITS], ['1.005', null, { ...LIMITS, precision: 2 }]],
  stepNumber: [
    [null, 1, 1, 1, LIMITS], [null, -1, 1, 1, LIMITS], [0.1, 1, 0.2, 1, LIMITS], [99, 1, 5, 1, LIMITS], [5, 1, 1, 10, LIMITS], [null, 1, 1, 1, { min: -1e21, max: 1e21, precision: null }], [1.25, -1, 0.5, 1, { ...LIMITS, precision: 1 }],
  ],
  pageCount: [[0, 10], [1, 10], [10, 10], [11, 10], [5, 0]],
  pageAfterResize: ['item', 'page'].flatMap((keep) => [[5, 10, 20, 95, keep], [5, 10, 50, 95, keep], [10, 10, 20, 95, keep], [3, 20, 10, 95, keep], [3, 20, 5, 95, keep], [1, 10, 20, 0, keep], [2, 10, 100, 12, keep]]),
  pageRange: [[1, 10, 0], [1, 10, 95], [10, 10, 95]],
  pageWindow: [1, 3, 4, 5, 10, 18, 20].flatMap((current) => [[current, 20, false], [current, 20, true]]).concat([[1, 7, false], [2, 5, true], [1, 0, false]]),
  clampPercent: [[-5], [150], [33.3], [NaN], ['40'], ['x'], [null, 0]],
  snapToStep: [[7, 0, 10, 3], [10, 0, 10, 3], [9.6, 0, 10, 3], [0.29, 0, 1, 0.1], [NaN, 2, 10, 1], [5.4, 0, 10, 0], [1.26, 0.05, 3, 0.1]],
  ratioOf: [[5, 0, 10], [-1, 0, 10], [3, 3, 3]],
  valueAtRatio: [[0.5, 0, 100, 1], [0.333, 0, 1, 0.05], [2, 0, 10, 1]],
  sliderKey: [['ArrowRight', 5, 0, 10, 1], ['ArrowLeft', 10, 0, 10, 3], ['PageUp', 5, 0, 100, 1], ['Home', 5, 2, 10, 1], ['End', 5, 2, 10, 1], ['x', 5, 0, 10, 1]],
  statDelta: [[110, null, 100], [90, null, 100], [100, 0.04, null], [100, -12.345, null], [100, null, 0], [null, null, 50]],
  splitStatUnit: [['1.234 ₫'], ['12%'], ['$1,200'], ['€5'], ['-$1,200'], ['€ -5'], ['42']],
  parseHex: [['#abc'], ['ABCDEF'], [' #AbCdEf '], ['red'], ['#12345']],
  contrastRatio: [['#000', '#fff'], ['#17a2b8', '#ffffff'], ['#777777', '#ffffff'], ['x', '#fff']],
  tagFill: [['#17a2b8'], ['#fff'], ['#000080'], ['#facc15'], ['nope']],
  foldText: [['Đào tạo'], ['  Hà Nội '], ['ĐÀ NẴNG'], ['café'], ['']],
  editOutcome: [[' a ', 'a', false], ['', 'a', true], ['', 'a', false], ['b', 'a', false], ['', null, false]],
  wrapIndex: [[-1, 5], [5, 5], [2, 5], [1, 0]],
  odometerDigits: [['1,234.5'], ['-7 ₫']],
  nextSortOrder: [[null], ['ascend'], ['descend'], [null, ['descend']], ['descend', ['descend']]],
  pageRecords: [[[1, 2, 3, 4, 5], { current: 2, pageSize: 2 }], [[1, 2], { current: 3, pageSize: 2, total: 9 }], [[1, 2, 3], { current: 2, pageSize: 2, total: 9 }], [[1, 2, 3], false]],
}
// These take functions or nodes, so the call is described and the Dart test makes the same one.
const tree = core.buildTree(TREE)
const special = {
  descriptionRows: [[[1, 1, 1, 1], 3], [[2, 2, 1], 3], [[1, 3, 1], 3], [[5], 2], [[], 3]].map(([spans, column]) => ({ args: [spans, column], result: core.descriptionRows(spans, column, (n) => n).map((row) => row.map((cell) => cell.span)) })),
  sortRecords: ['ascend', 'descend', null].map((order) => ({ args: [[3, 1, 2, 11, 21], order], result: core.sortRecords([3, 1, 2, 11, 21], (a, b) => (a % 10) - (b % 10), order) })),
  tree: { data: TREE },
  flattenTree: [[], ['a'], ['a', 'a3'], ['a3'], ['a', 'a3', 'b']].map((open) => ({ args: [open], result: core.flattenTree(tree, new Set(open)).map((row) => [row.node.key, row.level, row.posInSet, row.setSize]) })),
  allExpandableKeys: [{ args: [], result: core.allExpandableKeys(tree) }],
  checkInfo: [[], ['a'], ['a1'], ['a31', 'a32'], ['b1'], ['a1', 'a2', 'a31', 'a32']].map((keys) => {
    const { checked, half } = core.checkInfo(tree, keys)
    return { args: [keys], result: { checked: [...checked].sort(), half: [...half].sort() } }
  }),
  toggleCheck: [[[], 'a'], [['a1', 'a31', 'a32'], 'a'], [['b1'], 'b'], [[], 'a31'], [['a31'], 'a3'], [['later', 'b1'], 'a31']].map(([keys, key]) => ({ args: [keys, key], result: core.toggleCheck(tree, keys, core.flattenTree(tree, new Set(['a', 'a3', 'b'])).find((row) => row.node.key === key).node) })),
}
const encode = (value) =>
  value instanceof Date ? { date: [value.getFullYear(), value.getMonth() + 1, value.getDate(), value.getHours(), value.getMinutes(), value.getSeconds()] }
  : typeof value === 'number' && !Number.isFinite(value) ? { number: String(value) }
  : value === undefined ? { undefined: true }
  : Array.isArray(value) ? value.map(encode)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)]))
  : value
const results = {
  ...Object.fromEntries(Object.entries(CALLS).map(([name, calls]) => [name, calls.map((args) => ({ args: encode(args), result: encode(core[name](...args)) }))])),
  ...special,
}
const jsonFile = `{\n${Object.entries(results).map(([name, list]) => `  "${name}": ${Array.isArray(list) ? `[\n${list.map((item) => `    ${JSON.stringify(item)}`).join(',\n')}\n  ]` : JSON.stringify(list)}`).join(',\n')}\n}\n`

/* ---------- the Vietnamese texts ---------- */

/** Texts that only the native packages have, in English and in Vietnamese. */
const NATIVE_TEXTS = {
  'ispa.native.done': ['Done', 'Xong'],
  'ispa.native.close': ['Close', 'Đóng'],
}

/** The texts that the components of a package ask for: `[file, key, English]`. */
const usedTexts = (pattern) =>
  globSync(pattern, { cwd: root })
    .filter((file) => !file.includes('.g.'))
    .flatMap((file) => {
      const source = readFileSync(path.join(root, file), 'utf8').replace(/^\s*(?:\/\/|\/?\*).*$/gm, '')
      const found = [...source.matchAll(/'(ispa\.[\w.-]+)',\s*(['"])((?:\\.|(?!\2).)*)\2/g)].map(([, key, , text]) => [file, key, text.replaceAll("\\'", "'")])
      const named = [...source.matchAll(/['"`]ispa\./g)].length
      if (found.length !== named) throw new Error(`${file} names ${named} texts, and ${found.length} of them have their English text beside them`)
      return found
    })
const used = { flutter: usedTexts('packages/flutter/lib/**/*.dart'), reactNative: usedTexts('packages/react-native/src/**/*.{ts,tsx}') }

/** The catalogue as `group.key`: two levels of quoted names and texts. */
const catalogue = {}
let group = ''
for (const [, name, open, text] of readFileSync(path.join(root, 'packages/blade/resources/lang/vi/element.php'), 'utf8').matchAll(/'(\w+)' => (?:(\[)|'((?:\\.|[^'\\])*)')/g)) {
  if (open) group = name
  else catalogue[`${group}.${name}`] = text.replace(/\\(['\\])/g, '$1').replace(/:([a-z]+)\b/g, '{$1}')
}
/** The catalogue writes `pageSize` and `avatar-group` as `page_size` and `avatar_group`. */
const vietnamese = (key) => {
  const name = key.replace('ispa.', '').replace('copy-button.', 'copy.').replace(/([a-z])([A-Z])/g, '$1_$2').replaceAll('-', '_').toLowerCase()
  const text = NATIVE_TEXTS[key]?.[1] ?? catalogue[name]
  if (!text) throw new Error(`packages/blade/resources/lang/vi/element.php has no ${name}, for ${key}`)
  return text
}
const textLines = (list) => lines([...new Set(list.map(([, key]) => key))].sort().map((key) => `'${key}': '${vietnamese(key).replace(/['\\$]/g, '\\$&')}',`))
const TEXT_NOTE = 'Generated by scripts/native.mjs from packages/blade/resources/lang/vi/element.php. Do not edit.'
const dartTexts = `// ${TEXT_NOTE}
// dart format off

/// The texts of the components in Vietnamese, by their key.
const ispaTextsVi = <String, String>{
${textLines(used.flutter)}
};
`
const tsTexts = `// ${TEXT_NOTE}

/** The texts of the components in Vietnamese, by their key. */
export const textsVi: Record<string, string> = {
${textLines(used.reactNative)}
}
`

/* ---------- write or check ---------- */

const files = {
  'packages/flutter/lib/src/theme/texts_vi.g.dart': dartTexts,
  'packages/react-native/src/theme/texts-vi.g.ts': tsTexts,
  'packages/flutter/lib/src/theme/tokens.g.dart': dartFile,
  'packages/flutter/test/fixtures/core.json': jsonFile,
  'packages/react-native/src/theme/tokens.g.ts': tsFile,
}

if (!process.argv.includes('--check')) {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
    writeFileSync(path.join(root, file), text)
    console.log(file)
  }
} else {
  const problems = Object.entries(files)
    .filter(([file, text]) => !existsSync(path.join(root, file)) || readFileSync(path.join(root, file), 'utf8') !== text)
    .map(([file]) => `${file} is out of date: run node scripts/native.mjs`)
  const texts = Object.assign({}, ...listContracts().map((contract) => contract.strings))
  for (const [key, [english]] of Object.entries(NATIVE_TEXTS)) texts[key] = english
  for (const [file, key, given] of [...used.flutter, ...used.reactNative]) {
    if (texts[key] === undefined) problems.push(`${file}: no contract has the text ${key}`)
    else if (texts[key] !== given) problems.push(`${file}: ${key} is "${given}" here and "${texts[key]}" in the contract`)
  }
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
  console.log('The native packages follow the tokens, the core and the contracts.')
}
