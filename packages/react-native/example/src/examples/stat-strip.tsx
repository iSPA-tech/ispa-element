import { IStatStrip, IStatTile } from '@ispa-tech/element-react-native'

export default function StatStripExample() {
  return (
    <IStatStrip cols={3}>
      <IStatTile label="Visitors" value={8421} delta={3.2} />
      <IStatTile label="Returns" value={3} tone="danger" valueTone="danger" />
      <IStatTile label="New customers" value={96} delta={0} />
    </IStatStrip>
  )
}
