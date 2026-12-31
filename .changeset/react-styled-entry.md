---
"@ispa-tech/element-react": patch
---

`@ispa-tech/element-react/styled` is a second entry with the same exports, where each component brings its own stylesheets. The page imports `tokens.css` once and gets the styles of the components it uses: 3.6 kB instead of 35 kB (gzip, Vite) for one button, 19 kB instead of 39.6 kB for the React starter. `all.css`, the single files and the main entry stay as they are.
