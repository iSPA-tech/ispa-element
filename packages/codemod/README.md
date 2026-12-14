# @ispa-tech/element-codemod

Moves a Vue 3 application from Ant Design Vue to iSPA Element, one component at a time. The rules come from the `replaces` block of each contract in `@ispa-tech/element-contracts`, so the codemod knows a component as soon as its contract does.

## Inventory

```bash
element-codemod inventory src 'modules/*/admin/**/*.vue' --tag a-tag,a-switch --out inventory.json
```

Per antd tag: how often it is used, in how many files, and which attributes, events and slots, each with its count. Run it before writing a `replaces` block: map what is in use, list the rest as `unsupported`.

## Rewrite

```bash
element-codemod rewrite src --only a-tag,message --dry-run
element-codemod rewrite src --only a-tag,message --report left.json
```

- An antd element named by a contract becomes the element component: tag, props, events and slots are renamed as the contract says. `<ATag>` and self-closing tags are handled.
- Only the rewritten names change. Everything else in the file keeps its formatting.
- A use the contract does not map (an unknown prop, an `unsupported` one, an object `v-bind`, a dynamic name) is not rewritten at all. The whole element is left as it is and listed in the report as `{ file, line, tag, reason }`, for a person to fix.
- `message`, `notification` and `Modal` (when it is used only for `Modal.confirm`) move from the `ant-design-vue` import to `@ispa-tech/element-vue`. Call sites do not change: the signatures are the same.

## License

MIT
