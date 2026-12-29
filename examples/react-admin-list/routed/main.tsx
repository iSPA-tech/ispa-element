import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Link, Navigate, Outlet, RouterProvider, useLocation } from 'react-router'
import { App } from '../src/App'
import { createFakeApi } from '../src/fake-api'
import { en } from '../src/locales/en'
import { useReactRouterSource } from './react-router-source'
import './style.css'

const api = createFakeApi()
// For the browser tests, which count the list requests.
Object.assign(window, { fakeApi: api })

function Shell() {
  const { pathname, search } = useLocation()
  return (
    <>
      <nav className="flex flex-wrap items-center gap-4 border-b border-border bg-surface px-3 py-2 text-sm sm:px-6" aria-label="Main">
        <Link to="/people" className="font-medium underline">
          People
        </Link>
        <Link to="/about" className="font-medium underline">
          About
        </Link>
        <code className="ml-auto break-all text-ink-muted" data-test="route">
          {pathname + search}
        </code>
      </nav>
      <Outlet />
    </>
  )
}

const People = () => <App api={api} messages={en} source={useReactRouterSource()} />

const About = () => (
  <main className="mx-auto max-w-6xl p-3 sm:p-6">
    <h1 className="text-xl font-semibold">About</h1>
    <p>Another screen of the app. Go back, and the list is as you left it.</p>
  </main>
)

const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: '/', element: <Navigate to="/people" replace /> },
      { path: '/people', element: <People /> },
      { path: '/about', element: <About /> },
    ],
  },
])

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
