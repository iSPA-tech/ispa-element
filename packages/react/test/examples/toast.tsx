import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/toast.css'
import { IButton, IToast, message } from '@ispa-tech/element-react'

export default function Example() {
  return (
    <>
      {/* Once, near the root of the application. */}
      <IToast />
      <IButton onClick={() => message.success('Saved')}>Save</IButton>
    </>
  )
}
