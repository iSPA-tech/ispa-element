// Two trees with the same saved keys: `write` stands under Books, which loads when it opens, and `old` is nowhere. The tree `Rights` is told the parent, `Unknown` is not.
export const SAVED = ['write', 'old']
export const PARENTS = { write: 'books' }
export const PAGES = { key: 'pages', title: 'Pages', isLeaf: true }
export const CHILDREN = [{ key: 'write', title: 'Write', isLeaf: true }, { key: 'delete', title: 'Delete', isLeaf: true }]
export const nodes = (loaded: boolean) => [{ key: 'books', title: 'Books', lazy: !loaded, ...(loaded ? { children: CHILDREN } : {}) }, PAGES]
