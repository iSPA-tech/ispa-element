import '@ispa-tech/element-css/result.css'
import { IResult } from '@ispa-tech/element-react'

// The Vue box as plain markup.
const BOX = 'i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0'

// The Vue button in its `md` size, which `DemoButton` does not have.
const BUTTON = 'inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all rounded-md expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px px-3 py-2 text-sm'
const PLAIN = `${BUTTON} bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover`
const PRIMARY = `${BUTTON} bg-primary text-on-primary hover:bg-primary-hover inset-ring-transparent depth:shadow-soft depth:hover:shadow-lift`

export default function ResultBasic() {
  return (
    <div className="grid gap-6 p-6 lg:grid-cols-2">
      <div className={BOX}>
        <IResult
          status="success"
          title="Payment received"
          subTitle="Order 2041 is paid. The customer gets an email with the receipt."
          extra={
            <>
              <a className={PRIMARY} href="/?example=button/variants">Back to orders</a>
              <button type="button" className={PLAIN}>Print the receipt</button>
            </>
          }
        />
      </div>
      <div className={BOX}>
        <IResult status="error" title="The import stopped" subTitle="3 of 120 rows could not be read." extra={<button type="button" className={PLAIN}>Download the error list</button>}>
          <ul className="list-disc space-y-1 pl-5">
            <li>Row 14: the email address is missing.</li>
            <li>Row 57: the date is not a date.</li>
            <li>Row 98: the price is negative.</li>
          </ul>
        </IResult>
      </div>
      <div className={BOX}>
        <IResult data-gate-target status="404" title="Page not found" subTitle="The page was moved or never existed." />
      </div>
      <div className={BOX}>
        <IResult data-gate-target status="info" title="Nothing to review" subTitle="New submissions will show up here." />
      </div>
    </div>
  )
}
