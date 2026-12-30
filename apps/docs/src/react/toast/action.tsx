import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/toast.css'
import { IButton, IToast, message } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function ToastAction() {
  const [posts, setPosts] = useState(['Spring offers', 'Welcome to the site'])

  // The message offers Undo; the action runs in code and the message closes itself.
  function remove(title: string) {
    setPosts((all) => all.filter((post) => post !== title))
    message.success({
      content: 'Post deleted',
      action: { label: 'Undo', onClick: () => setPosts((all) => [...all, title].sort()) },
    })
  }

  return (
    <div className="space-y-4 p-6">
      <IToast />
      <p className="max-w-prose text-sm text-ink-muted">A message can carry a button. Undo restores the post and closes the message. A message with a button stays for at least 10 seconds.</p>
      <ul className="space-y-2" data-testid="posts">
        {posts.map((post) => (
          <li key={post} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
            <span>{post}</span>
            <IButton size="sm" variant="danger" onClick={() => remove(post)}>{`Delete ${post}`}</IButton>
          </li>
        ))}
      </ul>
    </div>
  )
}
