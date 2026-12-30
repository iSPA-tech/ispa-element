---
'@ispa-tech/element-react': patch
'@ispa-tech/element-core': patch
'@ispa-tech/element-css': patch
'@ispa-tech/element-html': patch
'@ispa-tech/element-contracts': patch
---

React has the toast: put one `<IToast />` near the root and call `message.success('Saved')`, `error`, `warning`, `info` or `loading` from anywhere, with the same arguments, keys, counting and Undo button as in Vue. While a modal dialog is open the messages show over it and can be used. The styles are in `@ispa-tech/element-css/toast.css`. `element.css` of `element-html` contains them too.
