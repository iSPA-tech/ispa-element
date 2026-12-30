import IspaAlpine from '@ispa-tech/element-alpine'
// @ts-expect-error alpinejs ships no types
import Alpine from 'alpinejs'
import './blade.css'

if (new URLSearchParams(location.search).has('dark')) document.documentElement.classList.add('dark')

Alpine.plugin(IspaAlpine)
Alpine.start()
