import { icons, IIcon, ITag } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function TagExample() {
  const [cities, setCities] = useState(['Hanoi', 'Da Nang'])

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <ITag color="success">Delivered</ITag>
      <ITag color="purple" icon={<IIcon icon={icons.star} />}>
        VIP
      </ITag>
      {cities.map((city) => (
        <ITag key={city} closable onClose={() => setCities(cities.filter((other) => other !== city))}>
          {city}
        </ITag>
      ))}
    </View>
  )
}
