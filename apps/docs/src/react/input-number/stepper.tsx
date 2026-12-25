import '@ispa-tech/element-css/input-number.css'
import { IInputNumber } from '@ispa-tech/element-react'
import { useState } from 'react'

const sizes = ['sm', 'base', 'lg']

export default function InputNumberStepper() {
  const [quantity, setQuantity] = useState<number | null>(2)
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="stepper-basic">
        <h2 id="stepper-basic" className="text-sm font-semibold">Quantity</h2>
        <IInputNumber value={quantity} onChange={setQuantity} look="stepper" min={1} max={3} precision={0} aria-label="Quantity" data-testid="quantity" />
        <p className="text-sm text-ink-muted" data-testid="quantity-value">Quantity: {quantity}</p>
      </section>

      <section className="space-y-2" aria-labelledby="stepper-sizes">
        <h2 id="stepper-sizes" className="text-sm font-semibold">Full width, large</h2>
        <div className="w-full" data-testid="column">
          <IInputNumber value={1} look="stepper" size="lg" min={0} className="w-full" aria-label="Full width" data-testid="wide" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sizes.map((size) => (
            <IInputNumber key={size} value={1} look="stepper" size={size} aria-label={`Size ${size}`} data-size-example={size} />
          ))}
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="stepper-states">
        <h2 id="stepper-states" className="text-sm font-semibold">States</h2>
        <IInputNumber value={5} look="stepper" disabled aria-label="Disabled" />
        <IInputNumber value={2} look="stepper" controls={false} aria-label="No buttons" />
      </section>
    </div>
  )
}
