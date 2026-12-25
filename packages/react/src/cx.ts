/** Class names joined, the empty ones left out. */
export const cx = (...names: Array<string | false | null | undefined>): string | undefined => names.filter(Boolean).join(' ') || undefined
