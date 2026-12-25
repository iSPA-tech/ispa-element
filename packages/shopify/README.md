# iSPA Element for Shopify

A theme app extension with 26 blocks. A merchant adds them to any Online Store 2.0 theme from the theme editor, under Apps, and changes them there. No theme file is edited, and removing the app removes the blocks.

This package is not on npm. Each [release](https://github.com/iSPA-tech/ispa-element/releases) has the folder that goes into a Shopify app as `element-shopify-<version>.zip`.

## Put it in an app

1. Take the folder `element` from the zip file, or build it with `pnpm --filter @ispa-tech/element-shopify build`, which writes it to `dist/element`. Copy it into the `extensions` folder of the app. An app is needed, because Shopify installs a theme app extension only with one: `shopify app init` makes an empty one.
2. Run `shopify app dev` and open the theme editor of the development store. The blocks are under Add block, Apps.
3. Run `shopify app deploy` to give the blocks to the stores that have the app.

The app needs no access scope and no server for the blocks: they read what Shopify has on the page.

## The blocks

| Block | What it shows | Script |
|---|---|---|
| Announcement | A message in the color of its kind. The buyer can close it. | 1 kB |
| Breadcrumb | The way from the home page to the page | None |
| Buttons | One link as a button, or two beside each other | None |
| Card | A picture, a title, a text and a button | None |
| Contact form | A message to the email address of the store, through the contact form of Shopify | None |
| Countdown | The time until a date in the time zone of the store | 6 kB |
| Discount code | A code, and a button that copies it | 9 kB |
| Divider | A line, with or without words in it | None |
| Figures | Up to four numbers with their captions | None |
| Free shipping bar | How much is missing for free shipping. It follows the cart. | 1 kB |
| Gallery | Up to eight pictures that open large | 8 kB |
| Newsletter | A sign-up form. Shopify keeps the address with the customers. | None |
| Popup | A button that opens a text or a page of the store over the page | 3 kB |
| Product tabs | The description, and up to three texts or pages | 6 kB |
| Product tags | The tags of the product, as links to the products that share them | None |
| QR code | A code that opens the page on a phone | 1 kB, and 25 kB when the block is near the screen |
| Questions and answers | Up to eight, each with an answer that opens | None |
| Rating | The stars and the number of reviews, from the standard metafields `reviews.rating` and `reviews.rating_count` that review apps write | None |
| Read more | The first lines of a long text, and a button for the rest | 2 kB |
| Sale badge | What the buyer saves on the chosen variant, or that it is sold out | 1 kB |
| Size table | A table that the merchant writes as text | None |
| Specifications | Lines of the merchant, with the brand, the type and the SKU of the product | None |
| Steps | Up to four steps, such as those of an order | None |
| Stock | How many of the chosen variant are left, from the inventory of the store | 1 kB |
| Testimonials | Words of up to three customers | None |
| Timeline | Up to five events on a line | None |

A block about a product follows the product of the page. On another page, the merchant chooses a product in its settings. A block with nothing to say, such as a sale badge on a product at full price, writes nothing.

## How it stands in a theme

- **Colors.** Each block has a light and a dark scheme, for the section it stands in, and an accent color. The color of the text on the accent is chosen for contrast. Headings and longer texts keep the font of the theme.
- **Variables.** The variables of a block stand on its own element, `.ispa-store`. A theme that has a `--color-primary` of its own does not change the block, and the block does not change the theme. Every selector of the stylesheets names an `ispa-` class.
- **Files.** Shopify loads the stylesheet and the script of a block on the pages that have it, once each. Nothing loads on the other pages.
- **Languages.** English and Vietnamese, for the buyer (`locales/*.json`) and for the merchant (`locales/*.schema.json`). Another language is two more files with the same keys.
- **Without a script.** The content is in the page. A picture of the gallery is a link to the file, an answer opens by itself, and the forms send.

## Events that the blocks listen to

| Event | What changes |
|---|---|
| `shopify:cart:lines-update`, `shopify:cart:discount-update` | The free shipping bar reads the cart again when the `promise` of the event is done |
| `shopify:product:select` | The sale badge and the stock show the variant of the `promise` |

These are the standard storefront events of Shopify. For a theme that does not send the last one yet, the two blocks also read the field `id` of the product form when an option changes. A theme that sends no cart event shows the new amount on the next page.

## Limits

- Shopify allows 30 blocks, 100 kB of Liquid and 15 kB for each language file in an extension. The tests check these, and run the theme check of Shopify over the files.
- The sale badge and the stock know the first 250 variants of a product, which is as many as Liquid gives.
- The free shipping bar is for the currency of the store. It does not show to a buyer who pays in another one.
- The blocks have been tested with the rendered pages of a made-up store in Chromium, not in a real store yet.

## Work on a block

`src/blocks/<block>.liquid` is the block, `src/scripts/<block>.ts` its script, `src/snippets` what the blocks share, and `src/store.ts` the layout around the components. `test/cases/<block>.ts` has the settings that the tests try. Every case is compared with the markup of the Svelte components, then written to a page by `pnpm build`. The browser checks run on those pages:

```bash
pnpm --filter @ispa-tech/element-shopify build
pnpm --filter @ispa-tech/element-shopify test
pnpm gate:shopify
```
