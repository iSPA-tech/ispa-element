import { applyTheme, IspaProvider, readTheme } from '@ispa-tech/element-react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { App } from './App'
import { NotFoundPage } from './pages/NotFoundPage'
import { OverviewPage } from './pages/OverviewPage'
import { ProjectPage } from './pages/ProjectPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { TaskPage } from './pages/TaskPage'
import { TasksPage } from './pages/TasksPage'
import './style.css'

/** One text of the date field in the words of this application. */
const TEXTS: Record<string, string> = { 'ispa.datepicker.invalid': 'This is not a date. Write it like {format}' }
const text = (key: string, fallback: string) => TEXTS[key] ?? fallback

// The stored theme before the first paint.
applyTheme(readTheme())

const router = createBrowserRouter(
  [
    {
      element: <App />,
      children: [
        { path: '/', element: <OverviewPage /> },
        { path: '/tasks', element: <TasksPage /> },
        { path: '/tasks/:id', element: <TaskPage /> },
        { path: '/projects', element: <ProjectsPage /> },
        { path: '/projects/:id', element: <ProjectPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  // The folder the application is served from: `vite build --base=/showcase/tasks/`.
  // Without the last slash, so that `/showcase/tasks` opens as `/showcase/tasks/` does.
  { basename: import.meta.env.BASE_URL.replace(/(?<=.)\/$/, '') },
)

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <IspaProvider t={text}>
      <RouterProvider router={router} />
    </IspaProvider>
  </StrictMode>,
)
