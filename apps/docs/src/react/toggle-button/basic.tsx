import '@ispa-tech/element-css/toggle-button.css'
import { IToggleButton } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function ToggleButtonBasic() {
  const [liked, setLiked] = useState(false)
  const [likes, setLikes] = useState(128)
  const [starred, setStarred] = useState(true)

  return (
    <div className="flex max-w-xl flex-wrap items-center gap-3 p-6">
      <IToggleButton
        pressed={liked}
        onChange={(value) => {
          setLiked(value)
          setLikes((count) => count + (value ? 1 : -1))
        }}
        label="Like"
        count={likes}
        data-gate-target
      />
      <IToggleButton pressed={starred} onChange={setStarred} label="Favourite" icon="star" size="md" data-gate-target />
    </div>
  )
}
