import { IQrCode } from '@ispa-tech/element-react-native'

export default function QrCodeExample() {
  return <IQrCode value="https://example.com/orders/2041" label="Link to order 2041" size={180} />
}
