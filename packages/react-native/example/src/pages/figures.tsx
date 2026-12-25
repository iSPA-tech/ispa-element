import {
  IBreadcrumb, IButton, ICopyButton, ICount, ICountdown, IDescriptions, IIcon, icons, IQrCode, IRatingSummary, IReadMore, IStatistic, IStatStrip, IStatTile, ISteps, ITimeline,
  ITimelineItem, IUsageMeter,
} from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { Holds, Row, type GalleryEntry } from '../gallery'

const big = { fontSize: 26, fontWeight: '600' } as const
const sale = Date.now() + (2 * 86_400 + 5 * 3_600) * 1000
const soon = Date.now() + (3 * 3_600 + 20 * 60) * 1000
// An app writes to its clipboard here, such as with `expo-clipboard`.
const copy = () => {}
const open = () => {}

function Visitors() {
  const [visits, setVisits] = useState(12480)
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 16, rowGap: 8 }}>
      <ICount value={visits} style={big} />
      <ICount value={visits} mode="odometer" style={big} />
      <IButton size="sm" onPress={() => setVisits(visits + Math.floor(Math.random() * 900) + 100)}>New visitors</IButton>
    </View>
  )
}

export const entries: GalleryEntry[] = [
  {
    name: 'Statistic',
    render: () => (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 32, rowGap: 16 }}>
        <IStatistic title="Orders today" value={1284} />
        <IStatistic title="Average basket" value={342000} suffix="₫" />
        <IStatistic title="Opening hours" value="8 to 18" />
      </View>
    ),
  },
  { name: 'Count and odometer', render: () => <Visitors /> },
  { name: 'Countdown to the end of a sale', render: () => <ICountdown to={sale} label="Sale ends" /> },
  {
    name: 'Countdown, flip cards, and one that is over',
    render: () => (
      <View style={{ gap: 16 }}>
        <ICountdown to={soon} units={['hours', 'minutes', 'seconds']} look="flip" showDate={false} />
        <ICountdown to={new Date(2025, 2, 1, 9)} units={['days', 'hours']} />
      </View>
    ),
  },
  {
    name: 'Stat tiles',
    render: () => (
      <View style={{ gap: 12 }}>
        <IStatTile label="Revenue this month" value={128400000} format="currency" previous={112000000} spark={[4, 6, 5, 9, 8, 12]} onPress={open} />
        <IStatTile label="Orders waiting" value={14} delta={8} reverse tone="warning" valueTone="warning" badge="Ship today" />
        <IStatTile label="Storage used" value={72.5} format="percent" meter={72.5} description="36 GB of 50 GB" />
      </View>
    ),
  },
  {
    name: 'Stat strip',
    render: () => (
      <IStatStrip cols={3}>
        <IStatTile label="Visitors" value={8421} delta={3.2} />
        <IStatTile label="Returns" value={3} tone="danger" valueTone="danger" />
        <IStatTile label="New customers" value={96} delta={0} />
      </IStatStrip>
    ),
  },
  {
    name: 'Stat strip with an odd last tile',
    render: () => (
      <IStatStrip cols={4}>
        <IStatTile label="Open" value={12} />
        <IStatTile label="Paid" value={48} />
        <IStatTile label="Refunded" value={0} tone="danger" />
      </IStatStrip>
    ),
  },
  {
    name: 'Usage meter',
    render: () => (
      <View style={{ gap: 24 }}>
        <IUsageMeter
          label="Storage"
          unit="GB"
          max={50}
          segments={[{ label: 'Photos', value: 18, color: 'primary' }, { label: 'Documents', value: 7, color: 'info' }, { label: 'Backups', value: 4, color: 'neutral' }]}
        />
        <IUsageMeter label="Team seats" max={10} segments={[{ label: 'In use', value: 9 }]} />
        <IUsageMeter label="Monthly emails" max={1000} segments={[{ label: 'Sent', value: 1000 }]} />
      </View>
    ),
  },
  { name: 'Rating summary', render: () => <IRatingSummary average={4.5} count={214} distribution={{ 5: 150, 4: 44, 3: 12, 2: 5, 1: 3 }} /> },
  {
    name: 'Rating summary as a filter',
    render: () => (
      <Holds<number | null> first={4}>
        {(star, setStar) => <IRatingSummary average={4.2} count={58} distribution={{ 5: 30, 4: 18, 3: 6, 2: 3, 1: 1 }} filterable value={star} onChange={setStar} />}
      </Holds>
    ),
  },
  {
    name: 'Descriptions with borders',
    render: () => (
      <IDescriptions
        bordered
        items={[{ label: 'Order', value: '#20418' }, { label: 'Customer', value: 'Linh Tran' }, { label: 'Address', value: '12 Le Loi Street, Hue', span: 2 }]}
      />
    ),
  },
  {
    name: 'Descriptions',
    render: () => (
      <IDescriptions size="small" items={[{ label: 'Plan', value: 'Business' }, { label: 'Renews', value: '1 March 2027' }, { label: 'Payment', value: 'Bank transfer, once a year' }]} />
    ),
  },
  {
    name: 'Timeline',
    render: () => (
      <ITimeline>
        <ITimelineItem color="success">Order placed, 09:12</ITimelineItem>
        <ITimelineItem color="success">Payment received, 09:15</ITimelineItem>
        <ITimelineItem>Packed and waiting for the courier. The label is printed and the parcel is on the shelf by the door.</ITimelineItem>
        <ITimelineItem color="gray">Delivery</ITimelineItem>
      </ITimeline>
    ),
  },
  {
    name: 'Steps',
    render: () => (
      <ISteps current={1} items={[{ title: 'Cart', description: '3 items' }, { title: 'Payment', description: 'Card or cash on delivery' }, { title: 'Delivery', subTitle: '2 days' }]} />
    ),
  },
  {
    name: 'Small steps with an error',
    render: () => <ISteps current={1} size="small" status="error" items={[{ title: 'Upload' }, { title: 'Check', description: 'Two rows have no price' }, { title: 'Publish' }]} />,
  },
  {
    name: 'QR code',
    render: () => (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        <IQrCode value="https://ispa.tech" label="Website" size={140} />
        <IQrCode value="TICKET-2041" color="primary" size={140} icon={<IIcon icon={icons.star} color="#000000" />} />
      </View>
    ),
  },
  {
    name: 'Read more',
    render: () => (
      <IReadMore lines={2}>
        A hand-thrown stoneware mug with a matte glaze. It holds 350 ml, keeps coffee warm and goes in the dishwasher. Each one is shaped by hand, so the colour and the rim differ
        a little from mug to mug. We pack it in recycled paper.
      </IReadMore>
    ),
  },
  {
    name: 'Copy button',
    render: () => (
      <Row>
        <ICopyButton value="SPRING10" label="Copy code" onCopy={copy} />
        <ICopyButton value="https://ispa.tech" variant="primary" onCopy={copy} />
        <ICopyButton value="x" variant="ghost" disabled onCopy={copy} />
      </Row>
    ),
  },
  {
    name: 'Breadcrumb',
    render: () => (
      <IBreadcrumb items={[{ label: 'Home', onPress: open }, { label: 'Kitchen', onPress: open }, { label: 'Cups' }, { label: 'Stoneware mug, 350 ml' }]} />
    ),
  },
  { name: 'Breadcrumb with slashes', render: () => <IBreadcrumb separator="slash" items={[{ label: 'Settings', onPress: open }, { label: 'Billing' }]} /> },
]
