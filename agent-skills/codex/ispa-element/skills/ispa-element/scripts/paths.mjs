// Paths and file text for element-lookup.mjs, apart from it so that the Windows forms can be tested on any machine.
import { existsSync, readFileSync } from 'node:fs'
import nodePath from 'node:path'
import { fileURLToPath } from 'node:url'

/** A file as text with `\n` line ends and no byte order mark, whatever the checkout or the editor wrote. */
export const textOf = (file) => readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')

/** A path given on the command line or in the environment, which may be a `file:` URL. */
export const pathArg = (value) => (value?.startsWith('file:') ? fileURLToPath(value) : value)

/** The file or folder `relative` in `from` or in a folder above it. */
export function findUp(from, relative, path = nodePath, exists = existsSync) {
  for (let dir = from; ; dir = path.dirname(dir)) {
    const found = path.join(dir, relative)
    if (exists(found)) return found
    if (path.dirname(dir) === dir) return null
  }
}

/** A file as it is named to the reader: from the project folder when it is inside, in full when it is not (also on another drive). */
export function shownPath(root, file, path = nodePath) {
  const relative = path.relative(root, file)
  return !relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) ? file : relative
}
