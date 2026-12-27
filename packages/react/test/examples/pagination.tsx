import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/pagination.css'
import { IPagination } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [page, setPage] = useState(2)
  return <IPagination current={page} total={50} pageSize={10} onChange={(next) => setPage(next)} />
}
