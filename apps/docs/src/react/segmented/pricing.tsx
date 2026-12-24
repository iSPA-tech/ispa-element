import '@ispa-tech/element-css/segmented.css'
import { ISegmented } from '@ispa-tech/element-react'
import { mdiCheck } from '@mdi/js'
import { useState, type CSSProperties } from 'react'

// This example is Vietnamese, so numbers are formatted for vi-VN. Prices are for illustration only.
const cycles = [
  { label: 'Theo tháng', value: 'monthly' },
  { label: 'Theo năm (tiết kiệm 20%)', value: 'yearly' },
]
const plans = [
  { name: 'Cơ bản', hint: 'Một không gian làm việc', monthly: 199000, yearly: 166000, features: ['3 dự án', '40 mẫu cơ bản', 'Lưu lịch sử 7 ngày'] },
  {
    name: 'Pro',
    hint: 'Làm việc nhóm, lưu lịch sử không giới hạn',
    monthly: 399000,
    yearly: 333000,
    features: ['Không giới hạn dự án', 'Mời tối đa 10 người', 'Lưu lịch sử không giới hạn', 'Hỗ trợ ưu tiên'],
  },
]

// The Vue count in odometer mode as plain markup: it has no React version yet.
function Odometer({ value }: { value: number }) {
  const text = value.toLocaleString('vi-VN')
  const columns = Array.from(text, (char) => ({ char, digit: char >= '0' && char <= '9' ? Number(char) : null }))
  return (
    <span>
      <span data-part="value" aria-hidden="true" className="inline-flex tabular-nums">
        {columns.map((c, i) =>
          c.digit === null ? (
            <span key={columns.length - i} className="whitespace-pre">{c.char}</span>
          ) : (
            <span key={columns.length - i} data-part="digit-column" className="h-[1lh] overflow-clip">
              <span
                className="flex flex-col translate-y-[calc(var(--d)*-1lh)] transition-[translate] ease-smooth motion-reduce:transition-none duration-slow"
                style={{ '--d': c.digit } as CSSProperties}
              >
                {Array.from({ length: 10 }, (_, n) => (
                  <span key={n} className="h-[1lh]">{n}</span>
                ))}
              </span>
            </span>
          ),
        )}
      </span>
      <span data-part="final-text" className="sr-only">{text}</span>
    </span>
  )
}

export default function SegmentedPricing() {
  const [cycle, setCycle] = useState<string | number>('monthly')
  const [plan, setPlan] = useState(1)
  const yearly = cycle === 'yearly'
  return (
    <div className="p-4 sm:p-6">
      <div className="mx-auto flex w-[340px] max-w-full flex-col gap-3.5">
        <ISegmented value={cycle} onChange={setCycle} options={cycles} aria-label="Chu kỳ thanh toán" className="self-center" />

        <fieldset className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0">
          <legend className="sr-only">Gói</legend>
          {plans.map((p, i) => (
            <label
              key={p.name}
              className="group relative flex min-h-[108px] cursor-pointer items-center gap-3 rounded-xl bg-surface px-[18px] py-4 text-left inset-ring inset-ring-border transition-shadow duration-base ease-standard has-checked:inset-ring-2 has-checked:inset-ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
            >
              <input type="radio" name="plan-056" className="pointer-events-none absolute opacity-0" value={i} checked={plan === i} onChange={() => setPlan(i)} />
              <span
                aria-hidden="true"
                className="grid size-[22px] flex-none place-items-center rounded-full inset-ring-2 inset-ring-border-strong transition-shadow duration-base group-has-checked:inset-ring-primary"
              >
                <span className="size-2.5 scale-0 rounded-full bg-primary transition-transform duration-base ease-spring group-has-checked:scale-100 motion-reduce:transition-none" />
              </span>
              <span className="min-w-0 flex-1">
                <b className="flex items-center gap-1.5 text-base font-bold">
                  <span>{p.name}</span>
                  {i === 1 && <em className="inline-flex h-5 shrink-0 items-center rounded-md bg-primary-soft px-2 text-xs font-bold whitespace-nowrap text-primary-ink not-italic">Nên chọn</em>}
                </b>
                <small className="mt-0.5 block text-xs font-medium text-ink-muted">{p.hint}</small>
              </span>
              <span className="shrink-0 text-right">
                <span className="flex items-baseline justify-end text-2xl font-bold">
                  <Odometer value={yearly ? p.yearly : p.monthly} />
                  <span className="ml-0.5">₫</span>
                </span>
                <small className="block text-xs font-medium text-ink-muted">mỗi tháng</small>
                {yearly && (
                  <small className="block text-xs font-medium whitespace-nowrap text-ink-muted" data-testid="per-year">
                    {(p.yearly * 12).toLocaleString('vi-VN')} ₫ / năm
                  </small>
                )}
              </span>
            </label>
          ))}
        </fieldset>

        {/* Keyed by plan, so each switch replays the stagger. */}
        <ul className="m-0 list-none px-1 pt-1" aria-live="polite">
          {plans[plan]!.features.map((f, k) => (
            <li
              key={`${plan}-${k}`}
              className="flex h-[30px] animate-slide-in items-center gap-2.5 text-sm font-medium text-ink-muted [animation-delay:calc(var(--i)*50ms)]"
              style={{ '--i': k } as CSSProperties}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" className="flex-none text-success" aria-hidden="true">
                <path d={mdiCheck} fill="currentColor" />
              </svg>
              <span>{f}</span>
            </li>
          ))}
        </ul>

        {/* The Vue button (primary, large, block) as plain markup. */}
        <button
          type="button"
          className="inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all bg-primary text-on-primary hover:bg-primary-hover inset-ring-transparent px-3.5 py-2.5 text-sm rounded-md w-full expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px depth:shadow-soft depth:hover:shadow-lift"
          data-testid="start"
        >
          Bắt đầu với gói {plans[plan]!.name}
        </button>
      </div>
    </div>
  )
}
