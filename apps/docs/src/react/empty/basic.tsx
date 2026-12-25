import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/empty.css'
import { IButton, IEmpty } from '@ispa-tech/element-react'
import { useState } from 'react'

// The Vue box as plain markup.
const BOX = 'i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0'

// The `magnify` icon of the Vue example, at the size the component draws.
const magnify = (
  <svg width={24} height={24} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z" />
  </svg>
)

export default function EmptyBasic() {
  const [posts, setPosts] = useState<string[]>([])
  return (
    <div className="grid gap-6 p-6 lg:grid-cols-2">
      <div className={BOX}>
        <h2 className="text-sm font-semibold">Posts</h2>
        {posts.length ? (
          <ul className="divide-y divide-border text-sm">
            {posts.map((post) => (
              <li key={post} className="py-2">{post}</li>
            ))}
          </ul>
        ) : (
          <IEmpty
            title="No posts yet"
            description="Posts you write appear here, newest first."
            action={<IButton size="sm" variant="primary" onClick={() => setPosts(['My first post'])}>Write a post</IButton>}
          />
        )}
        {posts.length > 0 && <IButton size="sm" variant="ghost" onClick={() => setPosts([])}>Delete all posts</IButton>}
      </div>

      <div className={BOX}>
        <h2 className="text-sm font-semibold">Search results</h2>
        <IEmpty
          icon={magnify}
          title="No posts match these filters"
          description="Try a wider date range, or clear the filters to see every post."
          action={<IButton size="sm">Clear filters</IButton>}
        />
      </div>

      <div className={BOX}>
        <h2 className="text-sm font-semibold">Default text</h2>
        <IEmpty data-gate-target />
      </div>
    </div>
  )
}
