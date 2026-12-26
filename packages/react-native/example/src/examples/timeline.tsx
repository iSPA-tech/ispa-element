import { ITimeline, ITimelineItem } from '@ispa-tech/element-react-native'

export default function TimelineExample() {
  return (
    <ITimeline>
      <ITimelineItem color="success">Order placed, 09:12</ITimelineItem>
      <ITimelineItem color="success">Payment received, 09:15</ITimelineItem>
      <ITimelineItem>Packed and waiting for the courier</ITimelineItem>
      <ITimelineItem color="gray">Delivery</ITimelineItem>
    </ITimeline>
  )
}
