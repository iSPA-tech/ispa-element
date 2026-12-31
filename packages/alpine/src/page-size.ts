/** `x-data="ispaPageSize({ param, pages })"` on the form of a Blade pagination's size changer: a new size sends the form, with the page that `pages` has for it. */
export function ispaPageSize({ param, pages = null }: { param: string; pages?: Record<string, number> | null }) {
  return {
    send(this: { $root: HTMLFormElement; $refs: Record<string, HTMLInputElement> }) {
      const form = this.$root
      if (pages && this.$refs.page) this.$refs.page.value = String(pages[String(new FormData(form).get(param))] ?? 1)
      form.requestSubmit()
    },
  }
}
