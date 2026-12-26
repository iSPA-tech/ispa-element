import { IUsageMeter } from '@ispa-tech/element-react-native'

const used = [
  { label: 'Photos', value: 18, color: 'primary' as const },
  { label: 'Documents', value: 7, color: 'info' as const },
  { label: 'Backups', value: 4, color: 'neutral' as const },
]

export default function UsageMeterExample() {
  return <IUsageMeter label="Shop storage" unit="GB" max={50} segments={used} />
}
