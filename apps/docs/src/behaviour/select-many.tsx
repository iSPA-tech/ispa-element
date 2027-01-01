// The same page as select-many.vue, in React.
import '@ispa-tech/element-css/select.css'
import { ISelect } from '@ispa-tech/element-react'

const options = ['Hue', 'Hanoi', 'Da Lat'].map((label) => ({ label, value: label }))

export default function SelectMany() {
  return ['xs', 'sm', 'base', 'md', 'lg'].map((size) => (
    <div key={size}>
      <div data-testid={`one-${size}`}><ISelect multiple defaultValue={['Hue']} size={size} options={options} aria-label="One" className="w-full" /></div>
      <div data-testid={`all-${size}`}><ISelect multiple defaultValue={['Hue', 'Hanoi', 'Da Lat']} size={size} options={options} aria-label="All" className="w-full" /></div>
    </div>
  ))
}
