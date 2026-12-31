# @ispa-tech/element-tokens

Design tokens of iSPA Element for Tailwind CSS 4: semantic colours with light and dark values, status colours, chart colours, and motion (curves, durations, a calm and an expressive preset). CSS only.

## Use

```css
@import "tailwindcss";
@import "@ispa-tech/element-tokens";
```

Then the utilities exist: `bg-surface`, `text-ink-muted`, `border-border`, `bg-primary`, `text-success-ink`, `duration-base`, `ease-spring`, `animate-slide-in`.

Optional files:

| File | What it adds |
|---|---|
| `@ispa-tech/element-tokens/dark-variant.css` | A `dark:` variant that follows `.dark` and `[data-theme="dark"]`, for projects that have none of their own |
| `@ispa-tech/element-tokens/system-dark.css` | Dark values under the OS colour scheme, unless the page chooses light |
| `@ispa-tech/element-tokens/admin.css` | The iSPA admin's primitives: system font stacks, three slate-tinted shadows, and `neutral-*` as the slate ladder |

## Names the package defines

`tokens.css` sets only names of its own. It sets no name of Tailwind's default theme, so a site that imports it keeps its fonts, shadows and colours; a test in this package enforces that.

| Group | Names |
|---|---|
| Brand ladder | `--color-brand-50` to `--color-brand-950` |
| Base ladder (slate values) | `--color-base-50` to `--color-base-950` |
| Surfaces and text | `--color-bg`, `--color-surface`, `--color-surface-hover`, `--color-surface-sunken`, `--color-avatar`, `--color-border`, `--color-border-strong`, `--color-ink`, `--color-ink-muted`, `--color-ink-faint` |
| Brand roles | `--color-primary`, `--color-primary-hover`, `--color-primary-ink`, `--color-primary-soft`, `--color-on-primary`, `--color-focus` |
| Status | `--color-success`, `--color-warning`, `--color-danger`, `--color-info`, each with `-soft` and `-ink` |
| Charts | `--color-chart-1` to `--color-chart-5`, `--color-chart-other`, `--color-chart-grid`, `--color-chart-axis` |
| Glass and shade | `--color-glass`, `--color-glass-line`, `--color-shade`, `--color-shade-strong`, `--color-band-ok`, `--color-band-wait` |
| Curves | `--ease-standard`, `--ease-smooth`, `--ease-spring`, `--ease-selection` |
| Durations | `--transition-duration-instant`, `-fast`, `-base`, `-slow`, `-slower`, `-slowest`; aliases `--duration-fast`, `--duration-base` |
| Animations | `--animate-fade-in`, `--animate-slide-in`, `--animate-wiggle`, `--animate-shimmer` |
| Component knobs | `--control-h` and `--control-h-xs/sm/md/lg` (the height of the form controls; the Blade package has fixed heights and does not read them), `--chart-*` |

`admin.css` is the one file that sets Tailwind names: `--font-sans`, `--font-mono`, `--shadow-xs`, `--shadow-md`, `--shadow-lg` and `--color-neutral-50` to `--color-neutral-950`. Import it only where the page should look like the iSPA admin.

## Mapping a site palette

Set the semantic names to the site's colours after the import. The primitives (`brand`, `base`) can stay as they are: components read the semantic names.

```css
@import "@ispa-tech/element-tokens";

@theme static {
  --color-primary: #1e3a8a;
  --color-bg: #f8f3e8;
  --color-ink: #2b3651;
}
```

Dark values go under `.dark, [data-theme="dark"]`. The dark theme does not work them out from `--color-primary`: without values of your own a violet brand has the package's teal behind the text of a chosen row, a badge and a tag. Set these together, and check the contrast of `ink` on `soft`:

```css
.dark, [data-theme="dark"] {
  --color-primary: #7c3aed;                      /* the fill of a button, with --color-on-primary on it */
  --color-primary-ink: #c4b5fd;                  /* text in the brand colour */
  --color-primary-soft: rgb(124 58 237 / 0.24);  /* the surface behind that text */
  --color-primary-mark: #8b5cf6;                 /* a checked box, a slider, a spinner */
  --color-focus: #a78bfa;                        /* the focus ring */
}
```

## Also in the file

- One focus rule: `:focus-visible` gets a 2px outline in `--color-focus`.
- A reduced-motion clamp: under `prefers-reduced-motion: reduce`, animations and transitions take 0.01ms.

Both rules hold for the whole page, so a link or a button of the page itself gets the same ring. In a project that has pages or parts with styles of their own, `data-ispa-page-styles="off"` on such a part (or on `<body>`) keeps them out of it:

```html
<div data-ispa-page-styles="off">…the old part of the page…</div>
```

Do not put it around iSPA Element components: most of them take their focus ring from this rule. A page without Tailwind does not need it, because the files of `@ispa-tech/element-css` have no rule for the page.

- The expressive motion preset: `data-motion="expressive"` on `<html>` or any ancestor gives longer durations and a spring for selection.

## License

MIT
