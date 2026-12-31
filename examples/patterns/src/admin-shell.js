// The script of the comment in admin-shell.blade.php, for the preview. tests/blade.spec.ts compares the two.
const KEY = 'admin-sidebar'

function adminShell() {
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

export default adminShell
