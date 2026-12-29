import { IspaProvider } from '@ispa-tech/element-react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { createFakeApi } from './fake-api'
import { en } from './locales/en'
import { vi } from './locales/vi'
import './style.css'

const messages = new URLSearchParams(location.search).get('lang') === 'vi' ? vi : en
document.documentElement.lang = messages === vi ? 'vi' : 'en'

const api = createFakeApi()
// For the browser tests, which count the list requests.
Object.assign(window, { fakeApi: api })

const translate = (key: string, fallback: string) => messages.library[key] ?? fallback

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <IspaProvider t={translate}>
      <App api={api} messages={messages} />
    </IspaProvider>
  </StrictMode>,
)
