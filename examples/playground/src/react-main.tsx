import { lazy, StrictMode, Suspense, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { keyOfPreview, start } from './frame'
import './react.css'

const files = import.meta.glob<{ default: ComponentType<{ p: unknown }> }>('./generated/react/*.tsx')
const previews = Object.fromEntries(Object.entries(files).map(([file, load]) => [file.match(/([^/]+)\.tsx$/)![1], lazy(load)]))

const root = createRoot(document.getElementById('app')!)
start('react', (state, props) => {
  const Preview = previews[state.component.id]
  root.render(
    <StrictMode>
      <Suspense>
        <Preview key={keyOfPreview(state)} p={props} />
      </Suspense>
    </StrictMode>,
  )
})
