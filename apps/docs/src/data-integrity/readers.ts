// The names of the pages for packages/gate/src/input-method.spec.ts. The last one is written with its marks apart (NFD), as a file name of macOS is.
export const READERS = [
  { value: 'vuong', label: 'Nguyễn Minh Vương' },
  { value: 'han', label: 'Đặng Thị Ngọc Hân' },
  { value: 'street', label: 'Đường Nguyễn Thị Minh Khai' },
  { value: 'library', label: 'Thư viện Công giáo'.normalize('NFD') },
]
export const emptyCard = () => ({ title: '', note: '', reader: null as string | null, tags: [] as string[], book: null as string | null })

/** What the test reads and does beside the fields: the saved names, and a new render that has nothing to do with the fields. */
export const saved: string[] = []
export const expose = (hooks: Record<string, unknown>) => void Object.assign(window, { saved, ...hooks })

/** `&signal=none`: the page does not say that it waits for the server. */
export const signal = new URLSearchParams(location.search).get('signal') !== 'none'
