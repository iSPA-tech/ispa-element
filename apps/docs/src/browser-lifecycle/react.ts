import { createElement } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { fresh, ready, target } from './client.ts'
import Controls from './controls.tsx'

if (fresh) createRoot(target).render(createElement(Controls))
else hydrateRoot(target, createElement(Controls))
ready()
