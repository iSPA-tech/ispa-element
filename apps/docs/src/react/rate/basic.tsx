import '@ispa-tech/element-css/rate.css'
import { IRate } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function RateBasic() {
  const [score, setScore] = useState(3)
  const [half, setHalf] = useState(2.5)
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="rate-input">
        <h2 id="rate-input" className="text-sm font-semibold">Give a score</h2>
        <IRate value={score} onChange={setScore} aria-labelledby="rate-input" className="text-xl" data-testid="score" />
        <p className="text-sm text-ink-muted" data-testid="score-value">Score: {score}</p>
      </section>

      <section className="space-y-2" aria-labelledby="rate-half">
        <h2 id="rate-half" className="text-sm font-semibold">Half stars, and no clearing</h2>
        <IRate value={half} onChange={setHalf} allowHalf allowClear={false} aria-labelledby="rate-half" className="text-xl" data-testid="half" />
        <p className="text-sm text-ink-muted" data-testid="half-value">Half: {half}</p>
      </section>

      <section className="space-y-2" aria-labelledby="rate-read">
        <h2 id="rate-read" className="text-sm font-semibold">Read only, at three sizes</h2>
        <div className="flex flex-wrap items-center gap-4" data-testid="read">
          <IRate value={4.5} disabled allowHalf className="text-base" />
          <IRate value={3} disabled className="text-sm" />
          <IRate value={1} disabled count={3} className="text-xs" />
        </div>
      </section>
    </div>
  )
}
