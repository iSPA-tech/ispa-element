import IspaAlpine from '@ispa-tech/element-alpine'
// @ts-expect-error alpinejs ships no types
import Alpine from 'alpinejs'
import './blade.css'

Alpine.plugin(IspaAlpine)
Alpine.start()
