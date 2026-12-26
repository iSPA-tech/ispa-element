import { IButton, IPopover } from '@ispa-tech/element-react-native'

export default function PopoverExample() {
  return (
    <IPopover title="Delivery" content="Orders placed before 2 pm leave the same day." placement="bottomStart">
      <IButton>When is it sent?</IButton>
    </IPopover>
  )
}
