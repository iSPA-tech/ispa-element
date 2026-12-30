import { prefersReducedMotion } from './motion.ts'

export type ThemeChoice = 'light' | 'dark' | 'system'

const KEY = 'ispa.theme'
/** The window event `applyTheme` raises, with `{ choice }` in `detail`, so a second switch on the page stays in step. */
export const THEME_EVENT = 'ispa-theme'
const DARK = '(prefers-color-scheme: dark)'

/** The visitor's choice from `localStorage['ispa.theme']`; `system` when nothing valid is stored or storage is blocked. */
export function readTheme(): ThemeChoice {
  try {
    const stored = localStorage.getItem(KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch {
    return 'system'
  }
}

/** `light` or `dark` for a choice; `system` follows the OS. */
export function resolveTheme(choice: ThemeChoice): 'light' | 'dark' {
  if (choice === 'system') return typeof matchMedia === 'function' && matchMedia(DARK).matches ? 'dark' : 'light'
  return choice
}

/**
 * Put the resolved theme on `<html data-theme>` and tell the switches of the page, without remembering the choice: for a change that nobody chose on this
 * page, such as the OS that turns dark while the choice is `system`. Another tab can have stored a choice since, which stays.
 */
export function showTheme(choice: ThemeChoice): void {
  document.documentElement.dataset.theme = resolveTheme(choice)
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { choice } }))
}

/**
 * Put the resolved theme on `<html data-theme>` and remember the choice. The choice is written only when it differs
 * from what is stored, so `applyTheme(readTheme())` at start-up writes nothing. Blocked storage is ignored.
 */
export function applyTheme(choice: ThemeChoice): void {
  const same = choice === readTheme()
  if (!same) {
    try {
      localStorage.setItem(KEY, choice)
    } catch {
      // Blocked or full: the theme still applies to this page.
    }
  }
  showTheme(choice)
}

/** Those that watch now. One listener serves them all, so that a choice of another tab is shown, and told to each of them, once. */
const watching = new Set<object>()
// Only the other tabs get this event. Without a key the whole storage was emptied.
const onStorage = (event: StorageEvent) => {
  if (event.key === KEY || event.key === null) showTheme(readTheme())
}

/**
 * Call `onChange(choice)` whenever `applyTheme` or `showTheme` runs on this page, whoever called it. A choice that another tab stores is shown here too:
 * the tabs share what is remembered, so one that kept an older choice would mark the wrong one. Returns the cleanup.
 */
export function watchTheme(onChange: (choice: ThemeChoice) => void): () => void {
  const listener = (event: Event) => onChange((event as CustomEvent<{ choice: ThemeChoice }>).detail.choice)
  watching.add(listener)
  window.addEventListener(THEME_EVENT, listener)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(THEME_EVENT, listener)
    watching.delete(listener)
    if (!watching.size) window.removeEventListener('storage', onStorage)
  }
}

/** Call `onChange` when the OS switches between light and dark. Returns the cleanup. */
export function watchSystemTheme(onChange: () => void): () => void {
  if (typeof matchMedia !== 'function') return () => {}
  const query = matchMedia(DARK)
  query.addEventListener?.('change', onChange)
  return () => query.removeEventListener?.('change', onChange)
}

type Transition = { ready: Promise<unknown> }
type ViewDocument = Document & { startViewTransition?: (update: () => void) => Transition }

/**
 * `applyTheme` for a click. With `reveal`, where `document.startViewTransition` exists and the OS does not ask for
 * reduced motion, the new theme grows from the centre of `from` as a circle over 400ms. The motion is driven from
 * here with the Web Animations API on the view-transition pseudo-elements, so no stylesheet is needed. Everywhere
 * else the theme changes at once.
 */
export function changeTheme(choice: ThemeChoice, options: { from?: Element | null; reveal?: boolean } = {}): void {
  const doc = document as ViewDocument
  if (!options.reveal || typeof doc.startViewTransition !== 'function' || prefersReducedMotion()) {
    applyTheme(choice)
    return
  }
  const box = options.from?.getBoundingClientRect()
  const x = box ? box.left + box.width / 2 : window.innerWidth / 2
  const y = box ? box.top + box.height / 2 : window.innerHeight / 2
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const root = document.documentElement
  const transition = doc.startViewTransition(() => applyTheme(choice))
  void transition.ready
    .then(() => {
      // The two views are stacked as they are: the browser's own fade and blend are overridden, so the old theme stays
      // whole while the circle uncovers the new one.
      const keep = { opacity: [1, 1], mixBlendMode: ['normal', 'normal'] }
      root.animate(keep, { duration: 400, pseudoElement: '::view-transition-old(root)' })
      root.animate(
        { ...keep, clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 400, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {
      // The transition was skipped (another one started): the theme is already applied.
    })
}
