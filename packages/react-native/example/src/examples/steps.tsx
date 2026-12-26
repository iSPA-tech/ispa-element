import { IButton, ISteps } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

const checkout = [
  { title: 'Cart', description: '3 items' },
  { title: 'Payment', description: 'Card or cash on delivery' },
  { title: 'Delivery', description: 'Two working days' },
]

export default function StepsExample() {
  const [step, setStep] = useState(0)

  return (
    <View style={{ gap: 12 }}>
      <ISteps current={step} items={checkout} />
      <IButton variant="primary" onPress={() => setStep((step + 1) % checkout.length)}>
        {step === checkout.length - 1 ? 'Start again' : 'Continue'}
      </IButton>
    </View>
  )
}
