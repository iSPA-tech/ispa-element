import '@ispa-tech/element-css/read-more.css'
import { IReadMore } from '@ispa-tech/element-react'

export default function ReadMoreBasic() {
  return (
    <div className="grid max-w-md gap-8 p-6">
      <div>
        <h2 className="text-lg font-semibold text-ink">About the studio</h2>
        <IReadMore className="mt-2 text-sm text-ink-muted" lines={3}>
          Lan Anh opened the studio in 2019 with two treatment rooms and a small team. Today it has five rooms, a shop and a training space for therapists. Guests come for facials, massage and body care, and many stay for the quiet courtyard where tea is served after every visit. The team trains every month, keeps the menu short on purpose and writes each treatment plan by hand after a short talk with the guest.
        </IReadMore>
      </div>
      <div>
        <h2 className="text-lg font-semibold text-ink">Opening hours</h2>
        <IReadMore className="mt-2 text-sm text-ink-muted" lines={3}>Open every day from 9 am to 8 pm.</IReadMore>
      </div>
    </div>
  )
}
