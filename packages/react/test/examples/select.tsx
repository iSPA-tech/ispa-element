import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/select.css'
import { ISelect } from '@ispa-tech/element-react'

const cities = [{ value: 'hue', label: 'Hue' }, { value: 'hanoi', label: 'Hanoi' }]

export default function Example() {
  return <ISelect options={cities} defaultValue="hue" aria-label="City" />
}
