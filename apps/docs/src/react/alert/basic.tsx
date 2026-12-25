import '@ispa-tech/element-css/alert.css'
import '@ispa-tech/element-css/button.css'
import { IAlert, IButton } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function AlertBasic() {
  const [saved, setSaved] = useState(true)
  return (
    <div className="max-w-2xl space-y-6 p-6">
      <section aria-labelledby="alert-variants">
        <h2 id="alert-variants" className="mb-2 text-sm font-semibold">Variants</h2>
        <IAlert data-gate-target>Maintenance is planned for Sunday at 02:00.</IAlert>
        <IAlert data-gate-target variant="info">A new version of the editor is available.</IAlert>
        <IAlert data-gate-target variant="success">Your changes are saved.</IAlert>
        <IAlert data-gate-target variant="warning">Your plan reaches its storage limit in 3 days.</IAlert>
        <IAlert data-gate-target variant="danger">The payment failed. Update the card to keep the site online.</IAlert>
      </section>

      <section aria-labelledby="alert-title">
        <h2 id="alert-title" className="mb-2 text-sm font-semibold">Title and accent</h2>
        <IAlert variant="danger" accent title="You do not have permission to open this page">
          Ask an administrator for the "Manage users" permission, then <a className="font-medium underline" href="/?example=button/variants">go back to the dashboard</a>.
        </IAlert>
        <IAlert data-gate-target variant="warning" accent>An accent alert without a title.</IAlert>
      </section>

      <section aria-labelledby="alert-dismiss">
        <h2 id="alert-dismiss" className="mb-2 text-sm font-semibold">Dismissible</h2>
        <IAlert data-gate-target open={saved} onDismiss={() => setSaved(false)} variant="success" dismissible title="Password changed">
          Use the new password the next time you sign in.
        </IAlert>
        {!saved && <IButton size="sm" onClick={() => setSaved(true)}>Show the message again</IButton>}
      </section>
    </div>
  )
}
