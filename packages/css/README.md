# @ispa-tech/element-css

The styles of iSPA Element as plain compiled CSS. The page needs no Tailwind and no CSS reset. `@ispa-tech/element-react` uses these files; any other markup can use them too.

## Use

```bash
npm install @ispa-tech/element-css
```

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
| `badge.css`, `card.css` and so on | The rules of one component, and nothing outside its class. The README of `@ispa-tech/element-react` lists the files of each component. |
| `all.css` | The tokens and every component, for a page that would rather have one file. |

## Class names

| Class | Meaning |
|---|---|
| `.ispa-<component>` | The component |
| `.ispa-<component>__<part>` | A part of it |
| `.ispa-<component>--<value>`, `.ispa-<component>__<part>--<value>` | One value of a variant, for example `--primary` or `--md`. It is on each element it changes, so a component inside another one of the same kind keeps its own look. `bemClasses` of `@ispa-tech/element-core` gives the classes of every part. |
| `.ispa-<component>--<flag>`, `.ispa-<component>__<part>--<flag>` | Something that is on, for example `--dot` |

Sizes are in `px`, so they do not change with the font size a host theme sets on `<html>`. Parts that are a native button, field, heading, paragraph or table take the host theme's styles off first. A block that is a native button does too, except for the margin around it: that is the page's. Animations have names of their own (`ispa-fade-in`), and stop for people who asked for less motion.

## How the files are made

`scripts/build.ts` compiles the recipes of `@ispa-tech/element-core`, the same data the Vue components take their utilities from. A style is written once, in the recipe.

The build stops with an error that names the cause when a recipe uses something that cannot become a rule on a class of its own:

- `group-*`, `peer-*`, `in-*` and arbitrary selectors with `&` (`[&>svg]:…`), because they look at another element. The `nested` list of a recipe is for those.
- one value split over two classes, for example a ring width on the part and its colour on a variant. Give the part a custom property and let the variant set that.
- a utility that Tailwind does not know
- two variants or flags with the same name
