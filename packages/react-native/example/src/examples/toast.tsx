import { IButton, IToaster, toast } from '@ispa-tech/element-react-native'
import { View } from 'react-native'

const archive = () =>
  toast.info({ content: 'Product archived', action: { label: 'Undo', onPress: () => toast.success('Product restored') } })

export default function ToastExample() {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <IButton variant="primary" onPress={() => toast.success('Order saved')}>
          Save order
        </IButton>
        <IButton onPress={archive}>Archive product</IButton>
      </View>
      {/* An app needs only one IToaster, in the view at its root. The messages stand at the bottom of that view. */}
      <IToaster />
    </View>
  )
}
