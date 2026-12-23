import '@ispa-tech/element-css/drawer.css'
import { IDrawer } from '@ispa-tech/element-react'

// Smaller than the window, so that the check under a host theme can lay it out.
export default function DrawerOpen() {
  return (
    <div className="p-6">
      <p className="text-sm">The page behind the drawer.</p>
      <IDrawer open title="Edit post" extra="Help" footer="Saved a minute ago" data-gate-target style={{ width: 600, height: 400 }}>
        The content of the drawer.
      </IDrawer>
    </div>
  )
}
