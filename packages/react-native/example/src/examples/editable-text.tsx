import { IEditableText } from '@ispa-tech/element-react-native'
import { useState } from 'react'

// Send the name to your API here. Return a message to keep the field open with an error.
const save = (name: string) => (name.length < 3 ? 'Use at least 3 characters.' : undefined)

export default function EditableTextExample() {
  const [name, setName] = useState('Summer collection')

  return <IEditableText label="Collection name" value={name} onChange={setName} onSave={save} maxLength={60} />
}
