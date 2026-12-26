import { IButton, IEmpty, icons, IIcon } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function EmptyExample() {
  const [products, setProducts] = useState(0)

  return (
    <IEmpty
      title={products ? `${products} products added` : 'No products yet'}
      description="Products show here as soon as you add them."
      action={
        <IButton variant="primary" icon={<IIcon icon={icons.plus} />} onPress={() => setProducts(products + 1)}>
          Add product
        </IButton>
      }
    />
  )
}
