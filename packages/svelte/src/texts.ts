import { getContext, setContext } from 'svelte'

const TEXTS = Symbol('ispa-texts')
type Texts = Record<string, string>

/**
 * The texts of the components below this one, with the keys of the other packages: `setTexts({ 'ispa.modal.close': 'Đóng' })` in the layout of a
 * site. The parts that open later read them from `data-ispa-texts` on `<html>` or on any element around: put the same object there as JSON.
 */
export const setTexts = (texts: Texts): Texts => setContext(TEXTS, texts)

/** Call it while the component starts: `const text = getTexts()`, then `text('ispa.modal.close', 'Close')`. */
export function getTexts(): (key: string, fallback: string) => string {
  const texts = getContext<Texts | undefined>(TEXTS)
  return (key, fallback) => texts?.[key] ?? fallback
}
