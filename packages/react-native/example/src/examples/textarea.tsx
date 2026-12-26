import { IFormItem, ITextarea } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function TextareaExample() {
  const [note, setNote] = useState('')

  return (
    <IFormItem label="Delivery note">
      <ITextarea
        value={note}
        onChange={setNote}
        placeholder="Anything the courier should know"
        autoSize={{ minRows: 3, maxRows: 6 }}
        showCount
        maxLength={200}
      />
    </IFormItem>
  )
}
