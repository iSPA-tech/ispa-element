import { html, IMAGES, type Cases } from '../cases.ts'

const title = '<h2 class="ispa-store__heading">A few words about the store</h2>'
const text = '<div class="ispa-store__rte rte"><p>Write what a buyer should know before the first order.</p></div>'
export default {
  basic: { same: [['ICard', { children: html(`<div class="ispa-store__stack">${title}${text}</div>`) }]] },
  picture: {
    settings: { image: IMAGES[0], button: 'Read more', link: '/pages/about', center: true, bordered: false },
    same: [
      ['ICard', {
        bordered: false,
        children: html(
          `<div class="ispa-store__stack"><img src="${IMAGES[0]!.src}#1200" width="1200" height="900" alt="A shirt" loading="lazy" class="ispa-store__image" sizes="(min-width: 990px) 600px, 100vw">${title}${text}` +
            '<div><a class="ispa-button ispa-button--primary ispa-button--md" href="/pages/about">Read more</a></div></div>',
        ),
      }],
    ],
  },
  nothing: { settings: { title: '', text: '' }, empty: true },
} satisfies Cases
