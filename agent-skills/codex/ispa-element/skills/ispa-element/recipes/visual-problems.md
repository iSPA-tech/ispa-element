# Find the cause of a visual problem

1. Everything is unstyled: `lookup check <page>` first. A `project WARN` line names what is missing:
   - Vue and Blade: the tokens import or the `@source` line. Its path is relative to the CSS file, and a wrong path fails without a message;
   - React: the stylesheet of the component and `tokens.css`, or `all.css`;
   - HTML: `element.css`, and the script for tags that need it.
2. One component is wrong: compare with `lookup show <component> --example`. Then `lookup show <component> --contract` for the allowed values: an unknown `variant` or `size` draws the default without an error.
3. Nothing opens or reacts: the script or plugin is missing (HTML, Blade), or the page never changes the state it owns (`react:modal.open`).
4. Dark theme is wrong: look for `data-theme` or `.dark` on `html`, and the `dark-variant.css` import in Vue.
5. A utility class has no effect: look at the cascade layers and at the order of the imports before you add `!important`. In a project with CSS of its own, rules for bare `button`, `input` or `table` outside a layer win over the components, and `@import "tailwindcss"` resets the old pages: put the old rules inside a wrapper class (guide "A project with its own CSS" on https://element.ispa.tech/en/getting-started/packages.md).
6. Overflow on a small screen: look for a fixed width in the page around the component; a table scrolls inside its own container.
7. After a Blade change run `php artisan view:clear`. After a CSS change rebuild.
8. Say what you saw in a browser. If you have none, say that the look was not checked.
