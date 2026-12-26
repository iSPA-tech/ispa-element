import { icons, IIcon, useIspaConfig } from '@ispa-tech/element-react-native'
import { View } from 'react-native'

export default function IconExample() {
  const { theme } = useIspaConfig()

  return (
    <View style={{ flexDirection: 'row', gap: 16 }}>
      {/* Inside a button or a field an icon takes its size and colour from there. */}
      <IIcon icon={icons.search} />
      <IIcon icon={icons.calendar} size={24} />
      <IIcon icon={icons.star} size={24} color={theme.colors.primaryInk} />
    </View>
  )
}
