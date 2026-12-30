// Tree logic: the rows that show for a set of open keys, and the checked and half checked keys.

/// One node of a tree.
class IspaTreeNode<K> {
  /// A node; [children] are added by [buildTree].
  IspaTreeNode({required this.key, this.data, this.parent, this.level = 0, this.isLeaf = false, this.disabled = false});

  /// Identifies the node.
  final K key;

  /// The item of the page the node was made from.
  Object? data;

  /// The nodes under this one.
  List<IspaTreeNode<K>> children = [];

  /// The node above, null for a root.
  final IspaTreeNode<K>? parent;

  /// Depth, 0 for a root.
  final int level;

  /// The page said it never has or loads children.
  final bool isLeaf;

  /// It keeps its checked state.
  final bool disabled;
}

/// A visible row of a tree.
typedef IspaTreeRow<K> = ({IspaTreeNode<K> node, int level, int posInSet, int setSize});

/// The nodes of the page's [items], read with the given functions.
List<IspaTreeNode<K>> buildTree<T, K>(
  Iterable<T> items, {
  required K Function(T item) keyOf,
  Iterable<T>? Function(T item)? childrenOf,
  bool Function(T item)? isLeafOf,
  bool Function(T item)? disabledOf,
}) {
  List<IspaTreeNode<K>> build(Iterable<T> list, IspaTreeNode<K>? parent) => [
    for (final item in list)
      () {
        final node = IspaTreeNode<K>(
          key: keyOf(item),
          data: item,
          parent: parent,
          level: parent == null ? 0 : parent.level + 1,
          isLeaf: isLeafOf?.call(item) ?? false,
          disabled: disabledOf?.call(item) ?? false,
        );
        final kids = childrenOf?.call(item);
        if (kids != null) node.children = build(kids, node);
        return node;
      }(),
  ];

  return build(items, null);
}

/// The rows that show: a node's children follow it when its key is in [expanded].
List<IspaTreeRow<K>> flattenTree<K>(List<IspaTreeNode<K>> roots, Set<K> expanded) {
  final rows = <IspaTreeRow<K>>[];
  void walk(List<IspaTreeNode<K>> list) {
    for (final (i, node) in list.indexed) {
      rows.add((node: node, level: node.level, posInSet: i + 1, setSize: list.length));
      if (node.children.isNotEmpty && expanded.contains(node.key)) walk(node.children);
    }
  }

  walk(roots);
  return rows;
}

// Every node, parents before their children.
Iterable<IspaTreeNode<K>> _all<K>(List<IspaTreeNode<K>> list) sync* {
  for (final node in list) {
    yield node;
    yield* _all(node.children);
  }
}

/// Keys of every node that has children.
List<K> allExpandableKeys<K>(List<IspaTreeNode<K>> roots) => [
  for (final node in _all(roots))
    if (node.children.isNotEmpty) node.key,
];

// The childless nodes a click reaches: a disabled node, and everything under it, keeps its state.
Iterable<IspaTreeNode<K>> _reachableLeaves<K>(IspaTreeNode<K> node) =>
    node.children.isEmpty ? [node] : node.children.where((child) => !child.disabled).expand(_reachableLeaves<K>);

/// Checked and half checked keys for the keys the page holds: a parent key stands for everything under it.
({Set<K> checked, Set<K> half}) checkInfo<K>(List<IspaTreeNode<K>> roots, Iterable<K> keys) {
  final given = keys.toSet();
  final checked = <K>{};
  final half = <K>{};
  void mark(List<IspaTreeNode<K>> list, bool inherited) {
    for (final node in list) {
      final on = inherited || given.contains(node.key);
      if (on) checked.add(node.key);
      mark(node.children, on);
    }
  }

  mark(roots, false);
  // Bottom up: a parent is checked when all its children are, half when only some are.
  void settle(IspaTreeNode<K> node) {
    if (node.children.isEmpty) return;
    node.children.forEach(settle);
    if (node.children.every((child) => checked.contains(child.key))) {
      checked.add(node.key);
    } else if (node.children.any((child) => checked.contains(child.key) || half.contains(child.key))) {
      half.add(node.key);
    }
  }

  roots.forEach(settle);
  half.removeAll(checked);
  return (checked: checked, half: half);
}

/// The checked keys, in tree order, after [node] is clicked; it checks as long as one node it reaches is unchecked.
List<K> toggleCheck<K>(List<IspaTreeNode<K>> roots, Iterable<K> keys, IspaTreeNode<K> node) {
  final checked = checkInfo(roots, keys).checked;
  final leaves = _reachableLeaves(node).toList();
  final turnOn = leaves.any((leaf) => !checked.contains(leaf.key));
  for (final leaf in leaves) {
    turnOn ? checked.add(leaf.key) : checked.remove(leaf.key);
  }
  // Parents follow their children, the deepest first.
  void settle(IspaTreeNode<K> parent) {
    if (parent.children.isEmpty) return;
    parent.children.forEach(settle);
    parent.children.every((child) => checked.contains(child.key)) ? checked.add(parent.key) : checked.remove(parent.key);
  }

  roots.forEach(settle);
  // A key without a node (its node is not loaded yet) stays: nobody could see it to clear it.
  final known = {for (final each in _all(roots)) each.key};
  return [
    for (final key in keys)
      if (!known.contains(key)) key,
    for (final each in _all(roots))
      if (checked.contains(each.key)) each.key,
  ];
}
