import '@ispa-tech/element-css/input-number.css'
import { IInputNumber } from '@ispa-tech/element-react'
import { useState } from 'react'

const money = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const digits = (text: string) => text.replace(/[^\d.-]/g, '')
const sizes = ['xs', 'sm', 'base', 'md', 'lg']

export default function InputNumberBasic() {
  const [quantity, setQuantity] = useState<number | null>(3)
  const [price, setPrice] = useState<number | null>(1250000)
  const [ratio, setRatio] = useState<number | null>(0.5)
  const [weight, setWeight] = useState<number | null>(12)
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="number-basic">
        <h2 id="number-basic" className="text-sm font-semibold">Limits and step</h2>
        <IInputNumber value={quantity} onChange={setQuantity} min={1} max={10} aria-label="Quantity" data-testid="quantity" />
        <p className="text-sm text-ink-muted" data-testid="quantity-value">Quantity: {quantity}</p>
      </section>

      <section className="space-y-2" aria-labelledby="number-format">
        <h2 id="number-format" className="text-sm font-semibold">Precision, formatter and addon</h2>
        <IInputNumber value={ratio} onChange={setRatio} min={0} max={1} step={0.05} precision={2} aria-label="Ratio" data-testid="ratio" />
        <IInputNumber value={price} onChange={setPrice} min={0} step={1000} formatter={money} parser={digits} addonAfter="USD" className="w-48" aria-label="Price" />
        <IInputNumber value={weight} onChange={setWeight} addonAfter="kg" className="w-36" aria-label="Weight" />
      </section>

      <section className="space-y-2" aria-labelledby="number-states">
        <h2 id="number-states" className="text-sm font-semibold">States</h2>
        <IInputNumber value={5} disabled aria-label="Disabled" />
        <IInputNumber value={99} status="error" aria-label="With an error" />
      </section>

      <section className="space-y-2" aria-labelledby="number-sizes">
        <h2 id="number-sizes" className="text-sm font-semibold">Sizes</h2>
        <div className="flex flex-wrap items-center gap-2">
          {sizes.map((size) => (
            <IInputNumber key={size} value={1} size={size} aria-label={`Size ${size}`} data-size-example={size} />
          ))}
        </div>
      </section>
    </div>
  )
}
