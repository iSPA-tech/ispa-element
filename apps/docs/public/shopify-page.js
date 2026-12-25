// The page of a store around a rendered Shopify block (public/shopify, written by packages/shopify/scripts/pages.ts). The switches are those of the
// other examples: ?theme=light|dark, and hostile=1 for a theme that styles every bare element.
{
  const params = new URLSearchParams(location.search)
  const dark = params.get('theme') === 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  for (const file of ['shopify-theme', ...(params.get('hostile') === '1' ? ['shopify-theme-hostile'] : [])]) document.write(`<link rel="stylesheet" href="/${file}.css">`)
  // A merchant chooses the scheme in the settings of a block; here the whole page is dark.
  document.addEventListener('DOMContentLoaded', () => {
    if (dark) for (const block of document.querySelectorAll('.ispa-store')) block.dataset.theme = 'dark'
  })
}
