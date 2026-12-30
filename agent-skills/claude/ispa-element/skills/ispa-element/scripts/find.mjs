// Finds a component by what it is for. Words only: no model, no network, and the same question always has the same answer.

const TONES = /[\u0300\u0301\u0303\u0309\u0323]/g
/** One spelling for each syllable: `xoá` and `xóa` differ only in the letter that carries the tone. */
const accented = (word) => { const d = word.normalize('NFD'); return d.replace(TONES, '') + (d.match(TONES) ?? []).join('') }
const plain = (word) => word.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd')

const split = (text) => text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** Prepares the word lists once per run. `entries`: [{ name, summary, group, extra }], `extra` being names or keywords the registry itself has. */
export function vocabulary(data, entries) {
  const canonical = new Map(Object.entries(data.synonyms).flatMap(([to, from]) => from.filter((w) => !w.includes(' ')).map((w) => [w, to])))
  const stop = new Set(data.stop)
  const neutral = new Set(data.neutral.flatMap((w) => [accented(w), plain(w)]))
  const known = new Set()
  const stem = (word) => {
    for (const form of [word, word.replace(/ies$/, 'y'), word.replace(/es$/, ''), word.replace(/s$/, ''), word.replace(/ing$/, ''), word.replace(/ing$/, 'e'), word.replace(/ed$/, ''), word.replace(/ed$/, 'e')]) {
      if (canonical.has(form)) return canonical.get(form)
      if (known.has(form) || neutral.has(form)) return form
    }
    return word
  }
  const words = (text, learn) => split(text).filter((w) => !stop.has(w)).map((w) => {
    const word = learn ? canonical.get(w) ?? (canonical.get(w.replace(/s$/, '')) ?? w) : stem(w)
    if (learn) known.add(word)
    return { raw: w, accented: accented(word), plain: plain(word) }
  })
  const phrase = (text) => ({ text, words: words(text, true) })
  const list = entries.map((entry) => {
    const own = data.components[entry.name] ?? { en: [], vi: [] }
    const texts = [...new Set([entry.name.replaceAll('-', ' '), ...own.en, ...own.vi, ...(entry.extra ?? [])])]
    const phrases = texts.map(phrase).filter((p) => p.words.length)
    return { ...entry, own, phrases, words: [...phrases.flatMap((p) => p.words), ...words(entry.summary ?? '', true)] }
  })
  const none = data.none.map((need) => ({ ...need, phrases: [...need.en, ...need.vi].map(phrase) }))
  return { list, none, words, neutral }
}

/** The best phrase of a list for the words of a question: whole phrases in order first, then the same words in another order. */
function best(phrases, asked, same) {
  let top = null
  const matched = new Set()
  for (const { text, words } of phrases) {
    const at = asked.findIndex((_, i) => words.every((w, j) => asked[i + j] && same(asked[i + j], w)))
    const spots = at >= 0 ? words.map((_, j) => at + j) : words.map((w) => asked.findIndex((a) => same(a, w)))
    if (spots.some((s) => s < 0) || new Set(spots).size < words.length) continue
    for (const s of spots) matched.add(s)
    const score = words.length * (at >= 0 ? 10 : 6)
    if (!top || score > top.score) top = { score, text }
  }
  return top && { ...top, matched }
}

/** No phrase is in the question: the components that share two or more of its words, and at least half of them. Never more than a hint. */
function weak(list, asked, counted, same) {
  return list.map((entry) => ({ ...entry, by: 'single words', score: counted.filter((i) => entry.words.some((w) => same(asked[i], w))).length }))
    .filter((f) => f.score >= 2 && f.score * 2 >= counted.length).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'en')).slice(0, 3)
}

/**
 * fits: a whole phrase of the component is in the question and little else is left over. near: words of the question that nobody
 * knows, or most of it, stay unmatched. none: needs that are known to have no component.
 */
export function rank(question, vocab) {
  const asked = vocab.words(question, false)
  // With accents in the question `bằng` is not `bảng`; without any, both are `bang`.
  const exact = asked.some((w) => w.accented !== w.plain)
  const same = (a, b) => (exact ? a.accented === b.accented : a.plain === b.plain)
  const counted = asked.map((w, i) => i).filter((i) => !vocab.neutral.has(exact ? asked[i].accented : asked[i].plain))
  const place = (item) => {
    const hit = best(item.phrases, asked, same)
    if (!hit) return null
    const left = counted.filter((i) => !hit.matched.has(i))
    return { ...item, score: hit.score, by: hit.text, left, covered: counted.length ? 1 - left.length / counted.length : 1 }
  }
  const order = (a, b) => b.score * b.covered - a.score * a.covered || b.covered - a.covered || (a.name ?? a.id).localeCompare(b.name ?? b.id, 'en')
  const found = vocab.list.map(place).filter(Boolean).sort(order)
  const none = vocab.none.map(place).filter(Boolean).sort(order)
  const value = (x) => x.score * x.covered
  const top = Math.max(0, ...found.map(value))
  // A need without a component wins over a component that knows only a part of the same words.
  const blocked = none.length && value(none[0]) >= top
  const close = found.filter((f) => value(f) >= top * 0.5)
  const good = blocked ? [] : close.filter((f) => f.covered > 0.5)
  const unmatched = counted.filter((i) => !found.some((f) => !f.left.includes(i)) && !none.some((n) => !n.left.includes(i)))
  const near = blocked ? [] : close.filter((f) => !good.includes(f))
  return { fits: good, near: good.length || near.length || blocked ? near : weak(vocab.list, asked, counted, same), none: blocked ? [none[0]] : [], unmatched: unmatched.map((i) => asked[i].raw) }
}
