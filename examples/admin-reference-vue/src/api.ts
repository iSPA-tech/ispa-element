import { SIMULATE_LABELS, type SimulateMode } from './domain'
import { createFakeApi } from './fake-api'

// `?simulate=fail-read` starts in that mode, which shows the first load of a screen in trouble.
const asked = new URLSearchParams(location.search).get('simulate')
export const api = createFakeApi({ mode: asked && asked in SIMULATE_LABELS ? (asked as SimulateMode) : 'normal' })
// For the browser tests, which count requests and flip the failure switch.
Object.assign(window, { fakeApi: api })
