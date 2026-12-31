import { CONFIRM_CLASSES } from './confirm.ts'
import { ERROR_EDGE, ERROR_MESSAGE } from './form-errors.ts'
import { NOTIFICATION_CLASSES } from './notification.ts'

// Every class the plugin adds from JavaScript, as literal names. A site's Tailwind build does not read this
// package's code, so the build writes these names to `classes.txt`; the site adds that file as a source:
//   @source "../node_modules/@ispa-tech/element-alpine/dist/classes.txt";
// Sites that use the Blade package add it too: its views do not contain every class of the confirm dialog.
export const SR_ONLY = 'sr-only'
export const INVISIBLE = 'invisible'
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

// Names that the script puts on the markup of the site: the check of a select option and the plus of a table row (`hidden`), the second
// copy of a ticker (`motion-reduce:hidden`), a disabled tree row. `test/classes.test.ts` finds a name that is added and not listed.
export const TOGGLED = 'hidden motion-reduce:hidden cursor-not-allowed text-ink-faint cursor-pointer'

/** Class names of the parts that confirm and notification build from JavaScript. */
const BUILT_IN_JS = [...Object.values(CONFIRM_CLASSES), ...Object.values(NOTIFICATION_CLASSES).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v)))]

/** All of the above, one name each, sorted. */
export const ALL_CLASSES: string[] = [
  ...new Set(
    [SR_ONLY, INVISIBLE, TOGGLED, ERROR_EDGE, ERROR_MESSAGE, ODOMETER_HOST, ODOMETER_COLUMN, ODOMETER_STRIP, ODOMETER_CELL, ODOMETER_SEPARATOR, ...Object.values(DURATIONS), ...BUILT_IN_JS].flatMap((s) => s.split(' ')),
  ),
].sort()
