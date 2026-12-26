import '@ispa-tech/element-css/qr-code.css'
import { IQrCode } from '@ispa-tech/element-react'

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Ccircle cx='10' cy='10' r='8' fill='%23006f83'/%3E%3C/svg%3E"

export default function QrCodeBasic() {
  return (
    <div className="flex flex-wrap items-start gap-8 p-6">
      <IQrCode value="https://element.ispa.tech/components/qr-code" label="Link to the docs" download data-gate-target />
      <IQrCode value="Hello from the café" color="primary" icon={icon} size={200} label="Greeting" data-gate-target />
    </div>
  )
}
