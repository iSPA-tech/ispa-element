import { createApi, SIMULATE_LABELS, type SimulateMode } from './data/api'

const asked = new URLSearchParams(location.search).get('simulate')
export const api = createApi(localStorage, { mode: asked && asked in SIMULATE_LABELS ? (asked as SimulateMode) : 'normal' })
// For the browser tests and for trying failures from the console.
;(window as unknown as { libraryApi: typeof api }).libraryApi = api
