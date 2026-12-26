import { ICopyButton } from '@ispa-tech/element-react-native'

// React Native has no clipboard of its own. Put yours here; with `expo-clipboard`: await Clipboard.setStringAsync(text)
const copy = async (text: string) => {
  console.log('Copy to the clipboard:', text)
}

export default function CopyButtonExample() {
  return <ICopyButton value="SPRING10" label="Copy discount code" onCopy={copy} />
}
