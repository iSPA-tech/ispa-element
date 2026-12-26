import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/step.css'
import '@ispa-tech/element-css/steps.css'
import { IButton, ISteps } from '@ispa-tech/element-react'
import { useState } from 'react'

const items = [{ title: 'Read the feedback' }, { title: 'Check the data' }, { title: 'Verify the sources' }, { title: 'Write and apply' }, { title: 'Close the feedback' }]
const detailed = [
  { title: 'Draft', description: 'Write the text' },
  { title: 'Review', subTitle: '2 days', description: 'A second pair of eyes' },
  { title: 'Publish', description: 'Goes live' },
]

export default function StepsBasic() {
  const [step, setStep] = useState(1)
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="st-wide">
        <h2 id="st-wide" className="text-sm font-semibold">Across, when there is room</h2>
        <div className="w-[44rem] max-w-full" data-testid="wide">
          <ISteps current={step} items={items} size="small" aria-labelledby="st-wide" />
        </div>
        <div className="flex gap-2">
          <IButton size="sm" data-testid="back" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</IButton>
          <IButton size="sm" variant="primary" data-testid="next" disabled={step === items.length - 1} onClick={() => setStep(step + 1)}>Next</IButton>
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="st-detail">
        <h2 id="st-detail" className="text-sm font-semibold">With sub titles, descriptions and a failed step</h2>
        <div className="w-[44rem] max-w-full" data-testid="detail">
          <ISteps current={1} status="error" items={detailed} aria-labelledby="st-detail" data-gate-target style={{ width: 704, maxWidth: '100%' }} />
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="st-narrow">
        <h2 id="st-narrow" className="text-sm font-semibold">Stacked, when the steps are narrow</h2>
        <div className="w-72" data-testid="narrow">
          <ISteps current={2} items={detailed} aria-labelledby="st-narrow" data-gate-target style={{ width: 288, maxWidth: '100%' }} />
        </div>
      </section>
    </div>
  )
}
