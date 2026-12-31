/** The words of the `<label>` of a control, without the marks that a screen reader skips. A label around the control is left out: it holds the control's own text too. */
export function labelText(control: { labels?: NodeListOf<HTMLLabelElement> | null } | null | undefined): string | undefined {
  const texts = [...(control?.labels ?? [])].map((label) => {
    if (label.contains(control as unknown as Node)) return ''
    const copy = label.cloneNode(true) as HTMLElement
    for (const mark of copy.querySelectorAll('[aria-hidden="true"]')) mark.remove()
    return copy.textContent?.replace(/\s+/g, ' ').trim() ?? ''
  })
  return texts.filter(Boolean).join(' ') || undefined
}
