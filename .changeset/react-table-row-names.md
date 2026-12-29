---
'@ispa-tech/element-react': patch
---

Table: each row checkbox is named with its row, as `Select row: Pear`. Before, every row checkbox was named "Select row", so a screen reader could not tell them apart. The name is the text of the first column that has a `dataIndex`, the rule the contract states and Vue follows. A test that finds a row checkbox by the exact name "Select row" needs the new name.
