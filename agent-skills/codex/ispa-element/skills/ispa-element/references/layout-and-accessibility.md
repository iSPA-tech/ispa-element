# Layout, small screens, accessibility

## Layout

- Page layout is yours: use the project's layout components and its styling system (Tailwind utilities where the project has Tailwind). The library components are the blocks inside it; `lookup list --grep card` (or `grid`, `divider`, `empty`, `result`) shows what exists.
- Do not restyle a component with a new class system. Colours, fonts and radii come from the design tokens. [3]
- The React, Svelte, Astro and HTML packages need no Tailwind, so do not add it for them. [4]

## Check before you finish

- [ ] At 375px wide there is no horizontal scroll of the page; wide tables scroll inside their own container. [1]
- [ ] Every action works with the keyboard only, and the focus ring is visible. Do not remove outlines. [1]
- [ ] Every field has a visible label tied to it (`IFormItem`, `html-for`, or `aria-label` for a control without a visible label).
- [ ] An icon-only button has a name (`ariaLabel` or `aria-label`, as `show button` prints it). [1]
- [ ] Loading, empty and error states exist and say what to do.
- [ ] Both themes are readable if the project has a dark theme: `data-theme="dark"` or `.dark` on `<html>`. [1][2]
- [ ] Nothing moves for a person who asked for reduced motion; the tokens handle the library's own motion. [1]
- [ ] Texts of the components follow the page language (Vue: `textsOf` with a locale pack; see the adapter README). [2]

The library's own checks run on its examples in Chromium only. They do not cover your screen, a screen reader, Safari or Firefox. [1]

## Sources

1. https://element.ispa.tech/guides/accessibility
2. https://element.ispa.tech/getting-started/vue and the README of each adapter
3. https://element.ispa.tech/guides/theming
4. packages/react/README.md, packages/svelte/README.md, packages/astro/README.md, packages/html/README.md
