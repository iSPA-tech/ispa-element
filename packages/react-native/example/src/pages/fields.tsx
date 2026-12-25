import { IEditableText, IFormItem, IInput, IInputNumber, ISelect, ITextarea } from '@ispa-tech/element-react-native'
import { View } from 'react-native'
import { Holds, type GalleryEntry } from '../gallery'

const cities = [
  { label: 'North', options: [{ value: 'hn', label: 'Hanoi' }, { value: 'hp', label: 'Hai Phong', disabled: true }] },
  { label: 'Central', options: [{ value: 'dn', label: 'Da Nang', description: 'Warehouse 2' }] },
  { label: 'South', options: [{ value: 'hcm', label: 'Ho Chi Minh City' }, { value: 'ct', label: 'Can Tho' }] },
]

export const entries: GalleryEntry[] = [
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
  {
    name: 'Textarea',
    render: () => (
      <View style={{ gap: 16 }}>
        <IFormItem label="Delivery note">
          <ITextarea placeholder="Anything the courier should know" showCount maxLength={200} />
        </IFormItem>
        <ITextarea label="Description" autoSize defaultValue={'A light linen shirt.\nWashed before sewing, so it keeps its size.\nMade in Hoi An.'} />
      </View>
    ),
  },
  { name: 'Textarea, disabled', render: () => <ITextarea label="Internal note" defaultValue="Closed with the order." disabled /> },
  {
    name: 'Input number',
    render: () => (
      <View style={{ gap: 12 }}>
        <IInputNumber label="Quantity" defaultValue={2} min={0} max={20} />
        <IInputNumber label="Weight" defaultValue={12.5} step={0.5} precision={1} addonAfter="kg" style={{ width: 240 }} />
        <IInputNumber label="Stock" value={48} disabled />
      </View>
    ),
  },
  {
    name: 'Input number with an error',
    render: () => (
      <IFormItem label="Discount in percent" error="At most 50 percent">
        <IInputNumber defaultValue={60} min={0} style={{ width: '100%' }} />
      </IFormItem>
    ),
  },
  {
    name: 'Select',
    render: () => (
      <View style={{ gap: 12 }}>
        <IFormItem label="Ship from">
          <ISelect defaultValue="dn" options={cities} showSearch allowClear />
        </IFormItem>
        <ISelect label="City" placeholder="Choose a city" options={cities} />
        <ISelect label="Country" value="vn" options={[{ value: 'vn', label: 'Vietnam' }]} disabled />
      </View>
    ),
  },
  { name: 'Select, several values', render: () => <ISelect multiple label="Delivery areas" defaultValue={['hn', 'dn', 'hcm']} options={cities} showSearch /> },
  {
    name: 'Editable text',
    render: () => (
      <View>
        <IEditableText defaultValue="Summer collection" label="Collection name" textStyle={{ fontSize: 20, lineHeight: 28, fontWeight: '600' }} />
        <Holds first="">
          {(value, set) => (
            <IEditableText
              value={value}
              onChange={set}
              label="Short description"
              placeholder="Add a short description"
              required={false}
              onSave={() => new Promise<void>((done) => setTimeout(done, 1200))}
            />
          )}
        </Holds>
      </View>
    ),
  },
]
