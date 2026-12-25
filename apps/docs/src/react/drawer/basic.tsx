import '@ispa-tech/element-css/drawer.css'
import { IDrawer } from '@ispa-tech/element-react'
import { useState } from 'react'
import { DemoButton, DemoInput } from '../demo'

export default function DrawerBasic() {
  const [shown, setShown] = useState<'right' | 'left' | 'bottom' | null>(null)
  const [title, setTitle] = useState('Spring retreat')
  const [log, setLog] = useState('Nothing yet')
  const close = () => setShown(null)
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="drawer-basic">
        <h2 id="drawer-basic" className="text-sm font-semibold">Edit in a panel from the right</h2>
        <p className="text-sm text-ink-muted">The close button, Escape and the dark area all emit close; the page decides whether to close.</p>
        <div className="flex flex-wrap items-center gap-3">
          <DemoButton onClick={() => setShown('right')}>Edit post</DemoButton>
          <DemoButton onClick={() => setShown('left')}>Navigation</DemoButton>
          <DemoButton onClick={() => setShown('bottom')}>Activity</DemoButton>
        </div>
        <p className="text-sm text-ink-muted" data-testid="log">{`Last event: ${log}`}</p>

        <IDrawer
          open={shown === 'right'}
          onClose={() => (setLog('Edit closed'), close())}
          onAfterOpenChange={(open) => setLog(open ? 'Edit opened' : 'Edit settled')}
          title="Edit post"
          width={480}
          extra={<DemoButton size="xs" onClick={() => setLog('Help clicked')}>Help</DemoButton>}
          footer={
            <div className="flex justify-end gap-2">
              <DemoButton size="base" onClick={close}>Cancel</DemoButton>
              <DemoButton size="base" look="primary" onClick={() => (setLog('Saved'), close())}>Save</DemoButton>
            </div>
          }
        >
          <label className="block text-sm" htmlFor="post-title">Title</label>
          <DemoInput id="post-title" value={title} onChange={(event) => setTitle(event.target.value)} />
        </IDrawer>

        <IDrawer open={shown === 'left'} onClose={close} title="Navigation" placement="left" width={280} maskClosable={false} destroyOnClose>
          <ul className="space-y-2 text-sm"><li>Posts</li><li>Media</li><li>Settings</li></ul>
        </IDrawer>

        <IDrawer open={shown === 'bottom'} onClose={close} title="Activity" placement="bottom" height={260} keyboard={false}>
          <p className="text-sm">Escape does not close this one; use the close button.</p>
        </IDrawer>
      </section>
    </div>
  )
}
