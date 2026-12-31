import { confirm } from '@ispa-tech/element-react'
import { useEffect, useRef } from 'react'
import { useBlocker, useLocation } from 'react-router'

/**
 * Guards the typed values of a dialog: asks before they are thrown away by Back, a link, a reload or the caller. When the
 * address changes with the dialog open and nothing to lose, or after "Discard", the dialog closes, so the list never changes
 * behind it. While `busy`, leaving is refused: a save that is on its way cannot be discarded.
 */
export function useUnsaved(state: { dirty: () => boolean; busy: () => boolean; close: () => void }) {
  const latest = useRef(state)
  useEffect(() => void (latest.current = state))

  // One question for every way out: Back a second time, while it is open, does not ask twice.
  const asking = useRef<Promise<boolean>>(undefined)
  const mayLeave = () =>
    latest.current.dirty()
      ? (asking.current ??= new Promise<boolean>((resolve) => {
          confirm({
            title: 'Discard your changes?',
            content: 'What you typed has not been saved.',
            okText: 'Discard',
            cancelText: 'Keep editing',
            okType: 'danger',
            onOk: () => resolve(true),
            onCancel: () => resolve(false),
          })
        }).finally(() => (asking.current = undefined)))
      : Promise.resolve(true)

  const blocker = useBlocker(() => latest.current.busy() || latest.current.dirty())
  const blocked = useRef(blocker)
  useEffect(() => {
    blocked.current = blocker
    if (blocker.state !== 'blocked') return
    if (latest.current.busy()) return blocker.reset()
    void mayLeave().then((yes) => {
      const now = blocked.current
      if (now.state === 'blocked') yes ? now.proceed() : now.reset()
    })
  }, [blocker])

  const { key } = useLocation()
  const opened = useRef(key)
  useEffect(() => {
    if (opened.current !== key) latest.current.close()
  }, [key])

  useEffect(() => {
    const onUnload = (event: BeforeUnloadEvent) => void (latest.current.dirty() && event.preventDefault())
    addEventListener('beforeunload', onUnload)
    return () => removeEventListener('beforeunload', onUnload)
  }, [])
  return { mayLeave }
}
