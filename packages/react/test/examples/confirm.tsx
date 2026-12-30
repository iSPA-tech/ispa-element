import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/confirm.css'
import { confirm, IButton, IConfirm } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [posts, setPosts] = useState(['Spring offers'])
  const remove = (post: string) =>
    confirm({ title: 'Delete this post?', content: post, okText: 'Delete', okType: 'danger', onOk: () => setPosts((all) => all.filter((one) => one !== post)) })
  return (
    <>
      {/* Once, near the root of the application. */}
      <IConfirm />
      {posts.map((post) => <IButton key={post} onClick={() => remove(post)}>{`Remove ${post}`}</IButton>)}
      <p>{`Posts: ${posts.length}`}</p>
    </>
  )
}
