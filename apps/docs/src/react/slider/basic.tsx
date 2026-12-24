import '@ispa-tech/element-css/slider.css'
import { ISlider } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function SliderBasic() {
  const [answer, setAnswer] = useState(3)
  const [volume, setVolume] = useState(40)
  const [finished, setFinished] = useState<number | null>(null)
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="sl-scale">
        <h2 id="sl-scale" className="text-sm font-semibold">A scale from 1 to 5</h2>
        <ISlider value={answer} onChange={setAnswer} min={1} max={5} aria-labelledby="sl-scale" data-testid="scale" />
        <p className="text-sm text-ink-muted" data-testid="scale-value">Answer: {answer}</p>
      </section>

      <section className="space-y-2" aria-labelledby="sl-volume">
        <h2 id="sl-volume" className="text-sm font-semibold">Steps of 10, and afterChange</h2>
        <ISlider value={volume} onChange={setVolume} step={10} aria-labelledby="sl-volume" data-testid="volume" onChangeEnd={setFinished} />
        <p className="text-sm text-ink-muted" data-testid="volume-value">Volume: {volume}</p>
        <p className="text-sm text-ink-muted" data-testid="volume-done">Finished at: {finished}</p>
      </section>

      <section className="space-y-2" aria-labelledby="sl-off">
        <h2 id="sl-off" className="text-sm font-semibold">Disabled</h2>
        <ISlider value={70} disabled aria-labelledby="sl-off" data-testid="off" />
      </section>
    </div>
  )
}
