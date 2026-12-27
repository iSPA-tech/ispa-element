// Small inline icons for the `icon` prop of IButton, so the example needs no icon package.
const icon = (path: string) => (
  <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
)

export const SearchIcon = icon('M9 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm4.5-1.5L17 17')
export const ClearIcon = icon('M5 5l10 10M15 5 5 15')
export const EditIcon = icon('M4 16l1-4 8.500-8.500a1.400 1.400 0 0 1 2 0l1 1a1.400 1.400 0 0 1 0 2L8 15l-4 1Z')
export const RetryIcon = icon('M16 10a6 6 0 1 1-2-4.500M16 3v4h-4')
export const SaveIcon = icon('M4 10.500l4 4 8-9')
export const TrashIcon = icon('M4 6h12M8 6V4h4v2m-6 0 1 11h6l1-11')
