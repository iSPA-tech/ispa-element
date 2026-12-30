---
'@ispa-tech/element-react': patch
'@ispa-tech/element-core': patch
'@ispa-tech/element-css': patch
'@ispa-tech/element-html': patch
'@ispa-tech/element-contracts': patch
---

React has the confirm dialog: put one `<IConfirm />` near the root and call `confirm({ title: 'Delete this post?', okType: 'danger', onOk: () => remove(id) })` from anywhere. OK is busy while the promise of `onOk` runs, a rejection keeps the dialog open, and `confirmText` asks for a text first. The styles are in `@ispa-tech/element-css/confirm.css`. `element.css` of `element-html` contains them too.
