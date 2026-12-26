import { IStatistic } from '@ispa-tech/element-react-native'
import { View } from 'react-native'

export default function StatisticExample() {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 32, rowGap: 16 }}>
      <IStatistic title="Orders today" value={1284} />
      <IStatistic title="Average basket" value={41.5} precision={2} prefix="$" />
    </View>
  )
}
