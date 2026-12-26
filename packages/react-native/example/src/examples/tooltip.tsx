import { IButton, icons, IIcon, ITooltip } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function TooltipExample() {
  const [starred, setStarred] = useState(false)

  // A long press shows the hint; a press does what the button does.
  return (
    <ITooltip title="Keep this order at the top">
      <IButton
        shape="flat"
        variant={starred ? 'primary' : 'default'}
        accessibilityLabel="Star order"
        selected={starred}
        icon={<IIcon icon={icons.star} />}
        onPress={() => setStarred(!starred)}
      />
    </ITooltip>
  )
}
