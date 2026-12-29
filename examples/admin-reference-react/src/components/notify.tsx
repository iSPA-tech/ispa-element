// The React package has no toast: short messages are alerts in a live region that leave by themselves.
import { IAlert } from '@ispa-tech/element-react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

type Notice = { id: number; text: string; variant: 'success' | 'danger' }
const Context = createContext<(text: string, variant?: Notice['variant']) => void>(() => {})
export const useNotify = () => useContext(Context)

export function NotifyProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([])
  const next = useRef(0)
  const dismiss = (id: number) => setNotices((all) => all.filter((n) => n.id !== id))
  const notify = useCallback((text: string, variant: Notice['variant'] = 'success') => {
    const id = ++next.current
    setNotices((all) => [...all.slice(-2), { id, text, variant }])
    // An error stays until it is dismissed.
    if (variant === 'success') setTimeout(() => dismiss(id), 4000)
  }, [])
  return (
    <Context.Provider value={notify}>
      {children}
      <div role="region" aria-label="Messages" aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-96">
        {notices.map((notice) => (
          <IAlert key={notice.id} variant={notice.variant} dismissible onDismiss={() => dismiss(notice.id)}>
            {notice.text}
          </IAlert>
        ))}
      </div>
    </Context.Provider>
  )
}
