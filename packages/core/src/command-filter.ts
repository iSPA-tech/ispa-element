/** Lower case, without accents, with đ as d, trimmed: "Đào tạo" becomes "dao tao". */
export function foldText(text: string): string {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim()
}

type Command = { label: string; keywords?: string[] }

// A lower rank is a better match: 0 label starts with the token, 1 a word of the label does, 2 the label contains
// it, 3 only a keyword does, -1 nothing.
function rankToken(label: string, words: string[], keywords: string[], token: string): number {
  if (label.startsWith(token)) return 0
  if (words.some((word) => word.startsWith(token))) return 1
  if (label.includes(token)) return 2
  if (keywords.some((keyword) => keyword.includes(token))) return 3
  return -1
}

/**
 * The items that match every word of `query` (accents and case ignored), best matches first: a label that starts
 * with the word, then a word of the label, then anywhere in the label, then a keyword. Items of one rank keep
 * their order. An empty query returns every item as it is.
 */
export function filterCommands<T extends Command>(items: T[], query: string): T[] {
  const tokens = foldText(query).split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return [...items]
  const ranked: Array<{ item: T; rank: number; index: number }> = []
  items.forEach((item, index) => {
    const label = foldText(item.label)
    const words = label.split(/[\s\-_/.]+/).filter(Boolean)
    const keywords = (item.keywords ?? []).map(foldText)
    let rank = 0
    for (const token of tokens) {
      const r = rankToken(label, words, keywords, token)
      if (r < 0) return
      rank = Math.max(rank, r)
    }
    ranked.push({ item, rank, index })
  })
  return ranked.sort((a, b) => a.rank - b.rank || a.index - b.index).map((entry) => entry.item)
}

/**
 * Whether a key event is the hotkey `mod+k` (`mod` is Ctrl or Cmd; also `alt`, `shift`). Exactly the named modifiers
 * must be down. An empty hotkey matches nothing.
 */
export function matchesHotkey(event: KeyboardEvent, hotkey: string): boolean {
  const parts = String(hotkey ?? '')
    .toLowerCase()
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length === 0) return false
  const key = parts[parts.length - 1]
  const mods = new Set(parts.slice(0, -1))
  const wantMod = mods.has('mod') || mods.has('ctrl') || mods.has('cmd') || mods.has('meta')
  const hasMod = event.ctrlKey || event.metaKey
  return (
    String(event.key).toLowerCase() === key &&
    hasMod === wantMod &&
    event.altKey === mods.has('alt') &&
    event.shiftKey === mods.has('shift')
  )
}
