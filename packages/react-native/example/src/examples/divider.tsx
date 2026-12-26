import { IButton, IDivider } from '@ispa-tech/element-react-native'
import { View } from 'react-native'

export default function DividerExample() {
  return (
    <View>
      <IButton block variant="primary">
        Pay by card
      </IButton>
      <IDivider>or</IDivider>
      <IButton block>Pay on delivery</IButton>
      <IDivider dashed />
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
        <IButton variant="link">Terms</IButton>
        <IDivider type="vertical" />
        <IButton variant="link">Returns</IButton>
      </View>
    </View>
  )
}
