// The fold of the side menu, for `x-data="adminShell"`. In resources/js/app.js, before Alpine starts:
// Alpine.data('adminShell', adminShell)
// A component of its own, so that the page also works under a Content-Security-Policy that forbids `eval`.
const KEY = 'admin-sidebar'

export default function adminShell() {
  return {
    collapsed: false,
    init() {
      // Remembered on this device. A private window can refuse storage: the menu then starts open.
      try {
        this.collapsed = localStorage.getItem(KEY) === 'closed'
      } catch {}
    },
    get expanded() {
      return !this.collapsed
    },
    get label() {
      return this.collapsed ? 'Expand sidebar' : 'Collapse sidebar'
    },
    fold() {
      this.collapsed = !this.collapsed
      try {
        localStorage.setItem(KEY, this.collapsed ? 'closed' : 'open')
      } catch {}
    },
    /** A window made wide closes the drawer of the narrow one. */
    widened() {
      if (window.innerWidth >= 1024) this.$dispatch('ispa-dialog-close', { id: 'menu-drawer' })
    },
  }
}
