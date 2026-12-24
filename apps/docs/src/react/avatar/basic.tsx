import '@ispa-tech/element-css/avatar.css'
import { IAvatar } from '@ispa-tech/element-react'

// A small picture drawn inline, so the gate needs no network.
const picture =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#0e7490"/><circle cx="20" cy="16" r="7" fill="#e0f2fe"/><path d="M6 40c0-9 6-13 14-13s14 4 14 13z" fill="#e0f2fe"/></svg>')
// Not an image: the browser reports a load error and the avatar shows its children.
const broken = 'data:image/png;base64,AAAA'

export default function AvatarBasic() {
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="av-sizes">
        <h2 id="av-sizes" className="text-sm font-semibold">Sizes: small, default, large and 72px</h2>
        <div className="flex items-center gap-3" data-testid="sizes">
          <IAvatar data-gate-target src={picture} alt="Small" size="small" />
          <IAvatar data-gate-target src={picture} alt="Default" />
          <IAvatar data-gate-target src={picture} alt="Large" size="large" />
          <IAvatar data-gate-target src={picture} alt="72 pixels" size={72} />
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="av-fallback">
        <h2 id="av-fallback" className="text-sm font-semibold">Without a picture, or when it fails</h2>
        <div className="flex items-center gap-3" data-testid="fallbacks">
          <IAvatar data-gate-target alt="Minh Vương">MV</IAvatar>
          <IAvatar data-gate-target src={broken} alt="Broken picture">BP</IAvatar>
          <IAvatar data-gate-target />
          <IAvatar data-gate-target shape="square" size={48}>SQ</IAvatar>
          <IAvatar data-gate-target size={64} alt="Large initials">LI</IAvatar>
        </div>
      </section>
    </div>
  )
}
