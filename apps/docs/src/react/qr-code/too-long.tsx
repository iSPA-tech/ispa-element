import '@ispa-tech/element-css/qr-code.css'
import { IQrCode } from '@ispa-tech/element-react'

const value = 'a'.repeat(4000)

export default function QrCodeTooLong() {
  return (
    <div className="p-6">
      <IQrCode value={value} label="Too long" download data-gate-target />
    </div>
  )
}
