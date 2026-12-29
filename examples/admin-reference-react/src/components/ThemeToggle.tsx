// The React package has no theme switch: a button on top of the theme functions of `element-core`.
import { applyTheme, resolveTheme, readTheme, watchSystemTheme, watchTheme } from '@ispa-tech/element-core'
import { IButton } from '@ispa-tech/element-react'
import { useSyncExternalStore } from 'react'
import { MoonIcon, SunIcon } from '../icons'

const subscribe = (changed: () => void) => {
  const stops = [watchTheme(changed), watchSystemTheme(changed)]
  return () => stops.forEach((stop) => stop())
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => resolveTheme(readTheme()) === 'dark')
  return <IButton className="size-9 px-0" shape="circle" icon={dark ? MoonIcon : SunIcon} aria-label="Theme: Dark" aria-pressed={dark} onClick={() => applyTheme(dark ? 'light' : 'dark')} />
}
