// Every class the plugin adds from JavaScript, as literal names. A site's Tailwind build does not read this
// package's code, so the build writes these names to `classes.txt`; the site adds that file as a source:
//   @source "../node_modules/@ispa-tech/element-alpine/dist/classes.txt";
// (Sites that use the Blade package need nothing: its views contain the same names.)
export const SR_ONLY = 'sr-only'
export const ODOMETER_HOST = 'inline-flex tabular-nums'
export const ODOMETER_COLUMN = 'h-[1lh] overflow-clip'
export const ODOMETER_STRIP = 'flex flex-col translate-y-[calc(var(--d)*-1lh)] transition-[translate] ease-smooth motion-reduce:transition-none'
export const ODOMETER_CELL = 'h-[1lh]'
export const ODOMETER_SEPARATOR = 'whitespace-pre'
export const DURATIONS: Record<string, string> = {
  instant: 'duration-instant',
  fast: 'duration-fast',
  base: 'duration-base',
  slow: 'duration-slow',
  slower: 'duration-slower',
  slowest: 'duration-slowest',
}

/** All of the above, one name each, sorted. */
export const ALL_CLASSES: string[] = [
  ...new Set(
    [SR_ONLY, ODOMETER_HOST, ODOMETER_COLUMN, ODOMETER_STRIP, ODOMETER_CELL, ODOMETER_SEPARATOR, ...Object.values(DURATIONS)].flatMap((s) => s.split(' ')),
  ),
].sort()
