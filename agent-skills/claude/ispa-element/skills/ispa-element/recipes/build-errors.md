# Find the cause of a build error

1. Read the first error, not the last. Later ones often follow from it.
2. Match it:
   - "has no exported member": `lookup type <Name>` for a type, `lookup find <name>` for a component. A type can be real and still not exported.
   - "is not assignable" on a prop: `lookup show <component> --prop <name>` prints the type with every type it uses.
   - "Failed to resolve component": the tag is neither imported nor registered.
   - "Cannot find package" or "module not found": compare with `lookup adapters` and [setup.md](../references/setup.md). A chart in Vue needs `apexcharts`.
   - an error inside `node_modules/@ispa-tech`: compare the numbers of all library packages first.
3. `lookup check <file>` finds wrong names, values and imports with their line. It also reports what a build accepts silently.
4. Change one thing, build again. Do not silence the error with `any`, `@ts-ignore` or a cast: the type usually names the mistake.
5. When the declarations and the behavior disagree, say so with the version, the smallest example and the file you read. Do not patch `node_modules`.
