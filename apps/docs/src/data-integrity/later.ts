// Saved keys whose node or option the page has not loaded yet: `a1` stands under a node that loads when it opens, `later` in the next page of the options.
export const SAVED = { rights: ['a1'], kinds: ['later', 'b'] }
export const KINDS = [{ value: 'a', label: 'Kind A' }, { value: 'b', label: 'Kind B' }]
export const NODES = [{ key: 'a', title: 'Books' }, { key: 'b', title: 'Pages', isLeaf: true }]
export const LOADED = [{ key: 'a', title: 'Books', children: [{ key: 'a1', title: 'Write', isLeaf: true }, { key: 'a2', title: 'Delete', isLeaf: true }] }, NODES[1]!]
