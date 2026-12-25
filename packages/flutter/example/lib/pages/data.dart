import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

import '../gallery.dart';

typedef _Product = ({String name, String category, int stock, double price});

const _products = <_Product>[
  (name: 'Stoneware mug', category: 'Kitchen', stock: 42, price: 12.50),
  (name: 'Linen apron', category: 'Kitchen', stock: 8, price: 34.00),
  (name: 'Canvas tote', category: 'Bags', stock: 120, price: 18.00),
  (name: 'Wool blanket', category: 'Home', stock: 5, price: 89.00),
  (name: 'Oak tray', category: 'Home', stock: 17, price: 27.50),
  (name: 'Notebook set', category: 'Office', stock: 64, price: 9.90),
  (name: 'Desk lamp', category: 'Office', stock: 11, price: 45.00),
  (name: 'Scented candle', category: 'Home', stock: 33, price: 16.00),
];

final _columns = <ITableColumn<_Product>>[
  ITableColumn(title: 'Product', width: 140, text: (row) => row.name, sorter: (a, b) => a.name.compareTo(b.name)),
  ITableColumn(title: 'Category', width: 92, text: (row) => row.category),
  ITableColumn(title: 'Stock', width: 76, align: TextAlign.end, text: (row) => '${row.stock}', sorter: (a, b) => a.stock - b.stock),
  ITableColumn(
    title: 'Price',
    width: 90,
    align: TextAlign.end,
    text: (row) => row.price.toStringAsFixed(2),
    sorter: (a, b) => a.price.compareTo(b.price),
  ),
];

const _categories = [
  ITreeNode(
    key: 'kitchen',
    title: 'Kitchen',
    children: [
      ITreeNode(key: 'cups', title: 'Cups and mugs'),
      ITreeNode(key: 'textiles', title: 'Aprons and towels'),
      ITreeNode(key: 'archive', title: 'Discontinued', disabled: true),
    ],
  ),
  ITreeNode(
    key: 'home',
    title: 'Home',
    children: [
      ITreeNode(
        key: 'living',
        title: 'Living room',
        children: [ITreeNode(key: 'blankets', title: 'Blankets and throws')],
      ),
    ],
  ),
  ITreeNode(key: 'gifts', title: 'Gift cards'),
];

final dataEntries = <GalleryEntry>[
  GalleryEntry(
    'Product table: scroll sideways, press a header to sort',
    (context) => ITable<_Product>(
      layout: ITableLayout.table,
      fixedFirst: true,
      data: _products,
      pageSize: 0,
      rowKey: (row) => row.name,
      initialSort: (column: 'Stock', order: SortOrder.ascend),
      columns: _columns,
    ),
  ),
  GalleryEntry(
    'Selection and pages',
    (context) => ITable<_Product>(
      selectable: true,
      data: _products,
      pageSize: 3,
      rowKey: (row) => row.name,
      initialSelectedKeys: const ['Linen apron'],
      onRowPressed: (_) {},
      columns: _columns,
    ),
  ),
  GalleryEntry('Empty table', (context) => ITable<_Product>(layout: ITableLayout.table, data: const [], columns: _columns.sublist(0, 2))),
  GalleryEntry(
    'Categories with checkboxes',
    (context) => const ITree<String>(
      nodes: _categories,
      checkable: true,
      showLine: true,
      initialExpandedKeys: ['kitchen', 'home', 'living'],
      initialCheckedKeys: ['cups'],
    ),
  ),
  GalleryEntry('Folders that load when they open', (context) => const _Folders()),
];

class _Folders extends StatefulWidget {
  const _Folders();

  @override
  State<_Folders> createState() => _FoldersState();
}

class _FoldersState extends State<_Folders> {
  final Map<String, List<ITreeNode<String>>> _files = {};

  Future<void> _load(ITreeNode<String> folder) async {
    await Future<void>.delayed(const Duration(milliseconds: 900));
    if (!mounted) return;
    setState(() {
      _files[folder.key] = [
        for (final month in ['January', 'February']) ITreeNode(key: '${folder.key}-$month', title: '$month.pdf', isLeaf: true),
      ];
    });
  }

  @override
  Widget build(BuildContext context) => ITree<String>(
    blockNode: true,
    initialSelectedKeys: const ['readme'],
    loadData: _load,
    nodes: [
      for (final (key, title) in [('invoices', 'Invoices'), ('reports', 'Reports')])
        ITreeNode(key: key, title: title, children: _files[key] ?? const []),
      const ITreeNode(key: 'readme', title: 'Read me first.txt', isLeaf: true),
    ],
  );
}
