import type { Alpine } from 'alpinejs'
import IspaAlpine, { toast, type ToastApi } from './index.ts'

// For sites that load Alpine as a static script. Load this file before Alpine: it registers the plugin when
// Alpine announces itself, and exposes the toast API for scripts outside Alpine (`IspaElement.toast.success(...)`).
declare global {
  interface Window {
    Alpine?: Alpine
    IspaElement?: { toast: ToastApi }
  }
}

window.IspaElement = { toast }
document.addEventListener('alpine:init', () => window.Alpine?.plugin(IspaAlpine))
