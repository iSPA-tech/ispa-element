import '@ispa-tech/element-css/theme-switch.css'
import { IThemeSwitch, type ThemeChoice } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function ThemeSwitchBasic() {
  const [last, setLast] = useState<ThemeChoice>()
  return (
    <div className="grid max-w-md justify-items-start gap-6 p-6">
      <p className="text-xs text-ink-muted">Segmented</p>
      <IThemeSwitch data-testid="segmented" onChange={setLast} data-gate-target />
      <p className="text-xs text-ink-muted">Toggle</p>
      <IThemeSwitch variant="toggle" data-testid="toggle" data-gate-target />
      <p className="text-sm text-ink" data-testid="last">{`Last choice: ${last ?? 'none'}`}</p>
    </div>
  )
}
