---
"@ispa-tech/element-alpine": minor
---

Blade upload with an `action`: a form that is sent while a file still goes up is refused, with the reason under the list, until the upload ends or the file is removed. Before, the form went without the file and nothing said so. A button with `formnovalidate` still sends it. A published copy of the language files needs the new text `upload.wait`. With `:show-upload-list="false"` a button beside the reason cancels the uploads (text `upload.cancel`). An upload in a closed panel or a tab that is not shown opens it. A published copy of the upload view has no line and no button: there the reason shows where its alert region is.
