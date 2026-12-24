import { IMAGES, type Cases } from '../cases.ts'

const items = IMAGES.map(({ src, width, height, alt }) => ({ src: `${src}#1600`, thumb: `${src}#800`, alt, width: width / 2, height: height / 2 }))
const all = Object.fromEntries(IMAGES.map((image, i) => [`image_${i + 1}`, image]))
export default {
  basic: { settings: all },
  square: { settings: { ...all, image_2: null, title: 'The shirt up close', columns: 2, shape: '1/1', captions: true } },
  editor: { shop: { request: { design_mode: true } }, same: [['IAlert', { variant: 'info', children: 'Choose the pictures in the settings of this block.' }]] },
  nothing: { empty: true },
} satisfies Cases
