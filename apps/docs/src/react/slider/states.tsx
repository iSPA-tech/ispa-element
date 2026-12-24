import '@ispa-tech/element-css/slider.css'
import { ISlider } from '@ispa-tech/element-react'

// Inline styles only: the gate also shows this page without Tailwind. The slider is as wide as the box around it.
export default function SliderStates() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16, padding: 24 }}>
      <div style={{ width: 320 }} data-gate-target>
        <ISlider value={40} aria-label="Volume" />
      </div>
      <div style={{ width: 320 }} data-gate-target>
        <ISlider value={70} disabled aria-label="Locked volume" />
      </div>
    </div>
  )
}
