---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-contracts': patch
---

`i-modal` gets `fullscreen`, `i-drawer` gets `headerStyle`, `maskStyle`, `contentWrapperStyle` and `rootClassName`, `i-collapse-panel` gets `forceRender`, and `i-popover` gets `overlayClassName`, `overlayStyle` and `overlayInnerStyle`. The codemod now maps these Ant Design props instead of reporting them.
