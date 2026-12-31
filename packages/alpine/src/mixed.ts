/**
 * `x-init="$ispaMixed($el, managed)"` on a Blade checkbox that is `indeterminate`: only a script can put the box in that state. A choice of the
 * user ends it, unless the page manages the state itself.
 */
export function showMixed(box: HTMLInputElement, managed = false): void {
  box.indeterminate = true
  if (managed) return
  box.addEventListener('change', () => {
    box.indeterminate = false
    box.removeAttribute('aria-checked')
  })
}
