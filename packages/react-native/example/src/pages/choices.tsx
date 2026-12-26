import {
  ICheckbox, ICheckboxGroup, IChipGroup, ICollapse, IPagination, IRadioGroup, IRate, ISegmented, ISlider, ISwitch, ITabs, IToggleButton,
} from '@ispa-tech/element-react-native'
import { View } from 'react-native'
import { Holds, Row, type GalleryEntry } from '../gallery'

const delivery = [
  { value: 'standard', label: 'Standard delivery', description: 'Three to five working days', extra: '$4' },
  { value: 'express', label: 'Express delivery', description: 'The next working day', extra: '$12' },
  { value: 'drone', label: 'Same day', description: 'Not offered in your area', disabled: true },
]
const ranges = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]
const categories = [
  { value: 'all', label: 'All', count: 48 },
  { value: 'coffee', label: 'Coffee', count: 12 },
  { value: 'tea', label: 'Tea', count: 9 },
  { value: 'bakery', label: 'Bakery', count: 27 },
  { value: 'seasonal', label: 'Seasonal', disabled: true },
]
const days = [
  { value: 'mon', label: 'Monday' },
  { value: 'tue', label: 'Tuesday' },
  { value: 'wed', label: 'Wednesday' },
  { value: 'thu', label: 'Thursday' },
]

export const entries: GalleryEntry[] = [
  { name: 'Pagination', render: () => <IPagination defaultCurrent={3} total={48} /> },
  {
    name: 'Pagination with a total and a page size',
    render: () => <IPagination defaultCurrent={6} defaultPageSize={20} total={385} showTotal={(total, [first, last]) => `${first}-${last} of ${total} orders`} />,
  },
  { name: 'Simple pagination', render: () => <IPagination defaultCurrent={2} total={90} simple showSizeChanger={false} /> },
  {
    name: 'Checkbox',
    render: () => (
      <View>
        <ICheckbox defaultValue>Send me the receipt by email</ICheckbox>
        <ICheckbox indeterminate>Some products selected</ICheckbox>
        <ICheckbox value disabled>Accept the store terms</ICheckbox>
      </View>
    ),
  },
  { name: 'Checkbox group with a limit', render: () => <ICheckboxGroup label="Days off" look="chip" max={2} defaultValue={['mon', 'wed']} options={days} /> },
  {
    name: 'Radio group',
    render: () => (
      <Holds first="week">
        {(value, set) => (
          <View style={{ gap: 8 }}>
            <IRadioGroup label="Report" options={ranges} value={value} onChange={set} />
            <IRadioGroup label="Report" look="button" options={ranges} value={value} onChange={set} />
            <IRadioGroup label="Report" look="button" buttonStyle="solid" options={ranges} value={value} onChange={set} />
          </View>
        )}
      </Holds>
    ),
  },
  { name: 'Radio cards', render: () => <IRadioGroup label="Delivery" look="card" options={delivery} defaultValue="standard" /> },
  {
    name: 'Switch',
    render: () => (
      <Holds first={true as boolean}>
        {(value, set) => (
          <View style={{ gap: 4 }}>
            <ISwitch value={value} onChange={set} title="Stock alerts" desc="A message when a product runs low" float="right" />
            <ISwitch value={value} onChange={set} label="Online orders" textOn="Open" textOff="Closed" colorOn="primary" showIcon />
            <ISwitch value={false} label="Saving" textOn="Saving" loading />
            <ISwitch value label="Card payments" textOn="Set by head office" size="small" disabled />
          </View>
        )}
      </Holds>
    ),
  },
  {
    name: 'Slider',
    render: () => (
      <View>
        <ISlider label="Discount" defaultValue={35} step={5} />
        <ISlider label="Fixed discount" value={60} disabled />
      </View>
    ),
  },
  {
    name: 'Rate',
    render: () => (
      <View>
        <IRate label="Your rating" defaultValue={3.5} allowHalf />
        <IRate value={4.5} size="sm" disabled />
      </View>
    ),
  },
  {
    name: 'Segmented',
    render: () => (
      <Holds first={'week' as string | number}>
        {(value, set) => (
          <View style={{ gap: 8 }}>
            {(['base', 'sm'] as const).map((size) => (
              <ISegmented key={size} label="Sales by" size={size} value={value} onChange={set} options={[...ranges, { value: 'year', label: 'Year', disabled: true }]} />
            ))}
          </View>
        )}
      </Holds>
    ),
  },
  { name: 'Chip group, one choice', render: () => <IChipGroup label="Category" options={categories} defaultValue="coffee" /> },
  {
    name: 'Chip group, several choices in one row',
    render: () => <IChipGroup label="Show in the menu" multiple size="sm" wrap={false} options={categories} defaultValue={['tea', 'bakery']} />,
  },
  {
    name: 'Toggle button',
    render: () => (
      <Holds first={true as boolean}>
        {(liked, set) => (
          <Row>
            <IToggleButton label="Like" pressed={liked} count={liked ? 128 : 127} onChange={set} />
            <IToggleButton label="Save" icon="bookmark" pressed={!liked} onChange={(on) => set(!on)} />
            <IToggleButton label="Favourite" icon="star" pressed={liked} onChange={set} />
            <IToggleButton label="Archived" disabled />
          </Row>
        )}
      </Holds>
    ),
  },
  {
    name: 'Tabs',
    render: () => (
      <ITabs
        label="Product"
        items={[
          { key: 'details', label: 'Details', children: 'Arabica beans, roasted in small batches every week.' },
          { key: 'stock', label: 'Stock', children: '42 bags in the shop, 120 in the warehouse.' },
          { key: 'reviews', label: 'Customer reviews', children: '4.7 out of 5 from 86 reviews.' },
          { key: 'history', label: 'History', disabled: true },
        ]}
      />
    ),
  },
  {
    name: 'Card tabs that play by themselves',
    render: () => (
      <ITabs
        type="card"
        autoplay
        items={[
          { key: 'order', label: 'Order', children: 'Choose your products and pay online.' },
          { key: 'pack', label: 'Pack', children: 'We pack the order the same day.' },
          { key: 'deliver', label: 'Deliver', children: 'A courier brings it to your door.' },
        ]}
      />
    ),
  },
  {
    name: 'Collapse',
    render: () => (
      <ICollapse
        accordion
        defaultValue={['shipping']}
        items={[
          { key: 'shipping', header: 'Shipping', content: 'Orders placed before 2 pm leave the same day.' },
          { key: 'returns', header: 'Returns', extra: '30 days', content: 'Bring the receipt to any shop.' },
          { key: 'payment', header: 'Payment', content: 'Card, bank transfer or cash on delivery.' },
        ]}
      />
    ),
  },
]
