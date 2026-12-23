# @ispa-tech/element-css

The styles of iSPA Element as plain compiled CSS. The page needs no Tailwind and no CSS reset. `@ispa-tech/element-react` uses these files; any other markup can use them too.

## Use

```css
@import "@ispa-tech/element-css/tokens.css";
@import "@ispa-tech/element-css/badge.css";
```

```html
<span class="ispa-badge ispa-badge--success ispa-badge--md">Paid</span>
```

| File | What it holds |
|---|---|
| `tokens.css` | The variables of `@ispa-tech/element-tokens`: colours (light, and dark under `.dark` or `[data-theme="dark"]`), curves and durations. Load it once per page. A page that already loads the tokens through Tailwind does not need it. Its selectors have no specificity, so your own `:root { --color-primary: … }` wins in any load order. |
| `badge.css`, `timeline.css`, `timeline-item.css` | The rules of one component, and nothing outside its class |

## Class names

| Class | Meaning |
|---|---|
| `.ispa-<component>` | The component |
| `.ispa-<component>__<part>` | A part of it |
| `.ispa-<component>--<value>` | One value of a variant, for example `--primary` or `--md`. Give one class for each variant. |
| `.ispa-<component>--<flag>` | Something that is on, for example `--dot` |

Sizes are in `px`, so they do not change with the font size a host theme sets on `<html>`. Parts that are a native `<button>` take the host theme's button styles off first.

## How the files are made

`scripts/build.ts` compiles the recipes of `@ispa-tech/element-core`, the same data the Vue components take their utilities from. A style is written once, in the recipe.

The build stops with an error that names the cause when a recipe uses something that cannot become a rule on a class of its own:

- `group-*`, `peer-*` and arbitrary values or variants (`w-[13px]`, `[&>svg]:…`)
- an animation, because its keyframes are global
- a transition without `motion-reduce:transition-none`, because the reduced-motion rule of the tokens is global
- one value split over two classes, for example a ring width on the component and its colour on a variant
