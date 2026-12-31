# A strict Content Security Policy

The usual build of Alpine runs each expression with `new Function`, which a policy without `'unsafe-eval'` refuses. Alpine has a build for such a policy, `@alpinejs/csp`, and the components of this package work with it. Your policy stays as it is: `'unsafe-eval'` is not needed.

```bash
npm install --save-exact @alpinejs/csp
```

```js
import Alpine from '@alpinejs/csp'
import IspaAlpine from '@ispa-tech/element-alpine'

Alpine.plugin(IspaAlpine)
Alpine.start()
```

A policy that the components work with:

```
default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data:
```

| Part | Why |
|---|---|
| `script-src 'self'` | Enough for the components. |
| A nonce | Only for `<x-ispa::theme-head>`, which sets the colour theme before the first paint: give it the nonce of the request with `nonce="…"`. Without this component no nonce is needed. |
| `style-src-attr 'unsafe-inline'` | About half of the components write a measure, a colour or a position in a `style` attribute (the width of a table column, the place of a slider). It allows `style="…"` on elements and no `<style>` element. A browser that refuses these attributes shows the component without them. |
| `img-src data:` | For a chosen file that `<x-ispa::upload>` shows, and pictures of your own. |
| `frame-src` | The hosts of `<x-ispa::embed>`, if you use it. |

## What your own expressions can hold

The limits of `@alpinejs/csp` are for every expression on the page, so also for the ones you write on a component:

| Works | Does not work |
|---|---|
| `open = true`, `count++`, `save($event)` | More than one statement: `count++; save()` |
| `a && b`, `a ? b : c`, `'Total: ' + total` | Arrow functions, template literals, `...`, `??`, `?.` |
| `x-data="{ open: false }"` | Methods and getters inside `x-data="{ … }"` |
| `$dispatch('x')`, `$ispaToast.success('Saved')` | Global names: `window`, `JSON`, `Math`, `fetch`, a function of your own on `window` |
| `$refs.name.focus()` | Setting a property of an element: `$el.hidden = true` |

Put what does not fit into `Alpine.data('name', () => ({ … }))` in your script file and call it from the page. The answer to a confirm is such a case:

```js
Alpine.data('posts', () => ({
  async remove(id) {
    if (await this.$ispaConfirm({ title: 'Delete this post?', danger: true })) await fetch(`/posts/${id}`, { method: 'DELETE' })
  },
}))
```

A value from PHP goes into an expression with `{{ \IspaTech\Element\Blade\Js::from($value) }}`. `Js::from()` and `@js` of Laravel write `JSON.parse(…)` for an array, and the build for a strict policy has no `JSON`.
