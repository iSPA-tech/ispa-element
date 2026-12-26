import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

typedef _Product = ({String name, int stock, double price});

const _products = <_Product>[
  (name: 'Stoneware mug', stock: 42, price: 12.50),
  (name: 'Linen apron', stock: 8, price: 34.00),
  (name: 'Canvas tote', stock: 120, price: 18.00),
  (name: 'Wool blanket', stock: 5, price: 89.00),
  (name: 'Oak tray', stock: 17, price: 27.50),
];

final _columns = <ITableColumn<_Product>>[
  ITableColumn(title: 'Product', width: 136, text: (row) => row.name, sorter: (a, b) => a.name.compareTo(b.name)),
  ITableColumn(title: 'Stock', width: 80, align: TextAlign.end, text: (row) => '${row.stock}', sorter: (a, b) => a.stock - b.stock),
  ITableColumn(title: 'Price', width: 72, align: TextAlign.end, text: (row) => row.price.toStringAsFixed(2)),
];

class TableExample extends StatefulWidget {
  const TableExample({super.key});

  @override
  State<TableExample> createState() => _TableExampleState();
}

class _TableExampleState extends State<TableExample> {
  List<Object> _selected = const [];

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 8,
    children: [
      ITable<_Product>(
        // The default, auto, shows each row as a card on a narrow screen.
        layout: ITableLayout.table,
        fixedFirst: true,
        columns: _columns,
        data: _products,
        rowKey: (row) => row.name,
        pageSize: 4,
        selectable: true,
        selectedKeys: _selected,
        onSelectionChanged: (keys, rows) => setState(() => _selected = keys),
      ),
      Text('${_selected.length} selected'),
    ],
  );
}
