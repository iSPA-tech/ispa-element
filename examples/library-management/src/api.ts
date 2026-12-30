import { createApi, SIMULATE_LABELS, type SimulateMode } from './data/api'

const asked = new URLSearchParams(location.search).get('simulate')
// Reading `localStorage` itself throws when the browser blocks storage, so it is read per call.
const storage = { getItem: (key: string) => localStorage.getItem(key), setItem: (key: string, value: string) => localStorage.setItem(key, value) }
export const api = createApi(storage, { mode: asked && asked in SIMULATE_LABELS ? (asked as SimulateMode) : 'normal' })
// For the browser tests and for trying failures from the console.
;(window as unknown as { libraryApi: typeof api }).libraryApi = api
