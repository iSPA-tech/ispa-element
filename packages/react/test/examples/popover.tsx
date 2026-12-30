import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/popover.css'
import { IButton, IPopover } from '@ispa-tech/element-react'

export default function Example() {
  return (
    <IPopover trigger="click" title="Filters" content="Only posts that are published.">
      <IButton>Filters</IButton>
    </IPopover>
  )
}
