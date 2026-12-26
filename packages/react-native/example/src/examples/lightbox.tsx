import { ILightbox } from '@ispa-tech/element-react-native'

// Small stand-ins; give the addresses of your pictures.
const photos = [
  {
    src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR42mNITvsIRww4OQCNkhS5XhJbeQAAAABJRU5ErkJggg==',
    alt: 'Stoneware mug on a table',
    caption: 'Stoneware mug, 350 ml',
  },
  {
    src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR42mPgW/oSjhhwcgBuihNRuz0ZGwAAAABJRU5ErkJggg==',
    alt: 'Linen apron on a hook',
    caption: 'Linen apron',
  },
  {
    src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR42mMQ2NkIRww4OQAojg95DVIUhgAAAABJRU5ErkJggg==',
    alt: 'Oak tray with cups',
    caption: 'Oak tray',
  },
]

export default function LightboxExample() {
  return <ILightbox items={photos} />
}
