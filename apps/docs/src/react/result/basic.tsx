import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/result.css'
import { IButton, IResult } from '@ispa-tech/element-react'

// The Vue box as plain markup.
const BOX = 'i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0'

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
              <IButton size="md" variant="primary" href="/?example=button/variants">Back to orders</IButton>
              <IButton size="md">Print the receipt</IButton>
            </>
          }
        />
      </div>
      <div className={BOX}>
        <IResult status="error" title="The import stopped" subTitle="3 of 120 rows could not be read." extra={<IButton size="md">Download the error list</IButton>}>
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
