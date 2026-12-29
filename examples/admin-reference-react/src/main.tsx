import { applyTheme, readTheme } from '@ispa-tech/element-core'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { NotifyProvider } from './components/notify'
import './style.css'

// The stored theme before the first paint.
applyTheme(readTheme())

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    {/* Without a transition the address and the search box change together, so what is typed after Enter stays. */}
    <BrowserRouter useTransitions={false}>
      <NotifyProvider>
        <App />
      </NotifyProvider>
    </BrowserRouter>
  </StrictMode>,
)
