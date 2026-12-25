import { IButton, icons, IFormItem, IIcon, IInput } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { Row, type GalleryEntry } from '../gallery'

const variants = ['default', 'primary', 'ghost', 'success', 'warning', 'danger', 'info', 'link', 'text', 'dashed'] as const
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

function Saves() {
  const [step, setStep] = useState<'idle' | 'busy' | 'done'>('idle')
  const save = async () => {
    setStep('busy')
    await wait(1200)
    setStep('done')
    await wait(1500)
    setStep('idle')
  }
  return (
    <Row>
      <IButton variant="primary" loading={step === 'busy'} done={step === 'done'} onPress={save}>
        {step === 'done' ? 'Saved' : 'Save'}
      </IButton>
      <IButton loading>Loading</IButton>
      <IButton done>Copied</IButton>
    </Row>
  )
}

export const entries: GalleryEntry[] = [
  { name: 'Variants', render: () => <Row>{variants.map((variant) => <IButton key={variant} variant={variant}>{variant}</IButton>)}</Row> },
  { name: 'Sizes', render: () => <Row>{(['xs', 'sm', 'base', 'md', 'lg'] as const).map((size) => <IButton key={size} size={size}>{size}</IButton>)}</Row> },
  {
    name: 'With an icon, and an icon alone',
    render: () => (
      <Row>
        <IButton variant="primary" icon={<IIcon icon={icons.plus} />}>New product</IButton>
        <IButton shape="flat" accessibilityLabel="Edit" icon={<IIcon icon={icons.pencil} />} />
        <IButton shape="circle" accessibilityLabel="Search" icon={<IIcon icon={icons.search} />} />
      </Row>
    ),
  },
  { name: 'Destructive', render: () => <Row>{(['primary', 'default', 'text'] as const).map((variant) => <IButton key={variant} danger variant={variant}>Delete</IButton>)}</Row> },
  { name: 'Loading and done', render: () => <Saves /> },
  { name: 'Disabled', render: () => <Row><IButton variant="primary" disabled>Save</IButton></Row> },
  { name: 'As wide as the page', render: () => <IButton block variant="primary">Continue</IButton> },
  {
    name: 'Input',
    render: () => (
      <View style={{ gap: 12 }}>
        <IFormItem label="Product name" required><IInput defaultValue="Linen shirt" allowClear showCount maxLength={40} /></IFormItem>
        <IFormItem label="Password"><IInput type="password" defaultValue="secret" /></IFormItem>
        <IInput label="Search orders" placeholder="Search orders" type="search" />
        <IFormItem label="Website" error="Enter a full address"><IInput defaultValue="example" addonBefore="https://" /></IFormItem>
        <IInput label="Weight" defaultValue="12" suffix="kg" size="sm" />
        <IInput label="Country" defaultValue="Vietnam" disabled />
      </View>
    ),
  },
]
