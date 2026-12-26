import { IPagination } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const showTotal = (total: number, [first, last]: [number, number]) => `${first}-${last} of ${total} orders`

export default function PaginationExample() {
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)

  return (
    <IPagination
      current={page}
      pageSize={size}
      total={385}
      showTotal={showTotal}
      onChange={(nextPage, nextSize) => {
        // Load the orders of this page here.
        setPage(nextPage)
        setSize(nextSize)
      }}
    />
  )
}
