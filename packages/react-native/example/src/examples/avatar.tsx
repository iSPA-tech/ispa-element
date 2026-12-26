import { IAvatar, icons, IIcon } from '@ispa-tech/element-react-native'
import { View } from 'react-native'

// A small stand-in; give the address of the customer's photo.
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR42mNITvsIRww4OQCNkhS5XhJbeQAAAABJRU5ErkJggg=='

export default function AvatarExample() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IAvatar alt="Maria Lopez" src={PHOTO} size="lg" />
      {/* Without a picture, the children are drawn. */}
      <IAvatar alt="Lan Tran" size="lg">
        LT
      </IAvatar>
      <IAvatar alt="Head office" size="lg" shape="square">
        <IIcon icon={icons.image} />
      </IAvatar>
    </View>
  )
}
