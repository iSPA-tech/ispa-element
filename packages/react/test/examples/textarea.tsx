import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/textarea.css'
import { ITextarea } from '@ispa-tech/element-react'

export default function Example() {
  return <ITextarea defaultValue="Call first" aria-label="Note" autoSize={{ minRows: 2, maxRows: 5 }} />
}
