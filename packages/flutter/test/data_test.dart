import 'package:flutter/services.dart';
import 'package:ispa_element/src/components/i_table.dart';
import 'package:ispa_element/src/components/i_tree.dart';
import 'package:ispa_element/src/foundation/check_mark.dart';

import 'harness.dart';

const _tree = [
  ITreeNode(
    key: 'clothing',
    title: 'Clothing',
    children: [
      ITreeNode(key: 'shirts', title: 'Shirts'),
      ITreeNode(key: 'shoes', title: 'Shoes', disabled: true),
    ],
  ),
  ITreeNode(key: 'home', title: 'Home', isLeaf: true),
];

typedef _Product = ({String name, int stock});

const _products = <_Product>[(name: 'Mug', stock: 12), (name: 'Apron', stock: 3), (name: 'Tote', stock: 40)];

ITable<_Product> _table({
  ITableLayout layout = ITableLayout.table,
  bool selectable = false,
  bool loading = false,
  bool fixedFirst = false,
  List<_Product> data = _products,
  int pageSize = 10,
  double? width,
  void Function(List<Object> keys, List<_Product> rows)? onSelectionChanged,
  ValueChanged<_Product>? onRowPressed,
  ValueChanged<ITableSort?>? onSort,
}) => ITable<_Product>(
  layout: layout,
  selectable: selectable,
  loading: loading,
  fixedFirst: fixedFirst,
  data: data,
  pageSize: pageSize,
  rowKey: (row) => row.name,
  onSelectionChanged: onSelectionChanged,
  onRowPressed: onRowPressed,
  onSort: onSort,
  columns: [
    ITableColumn(title: 'Product', width: width, text: (row) => row.name, sorter: (a, b) => a.name.compareTo(b.name)),
    ITableColumn(title: 'Stock', width: width, align: TextAlign.end, text: (row) => '${row.stock}', sorter: (a, b) => a.stock - b.stock),
  ],
);

double _y(WidgetTester tester, String text) => tester.getTopLeft(find.text(text)).dy;

void main() {
  testWidgets('tree: the arrow opens, a press on a row selects and gives up', (tester) async {
    final semantics = tester.ensureSemantics();
    final expanded = <List<String>>[];
    final selected = <List<String>>[];
    await pumpIspa(
      tester,
      ITree<String>(nodes: _tree, onExpand: (keys, _) => expanded.add(keys), onSelect: (keys, _) => selected.add(keys)),
    );
    expect(find.text('Shirts'), findsNothing);
    expect(tester.getSemantics(find.bySemanticsLabel('Clothing')), isSemantics(hasExpandedState: true, isExpanded: false));

    await tester.tap(find.bySemanticsLabel('Expand row'));
    await tester.pumpAndSettle();
    expect(expanded.last, ['clothing']);
    expect(selected, isEmpty);
    expect(tester.getSemantics(find.bySemanticsLabel('Clothing')), isSemantics(isExpanded: true));

    await tester.tap(find.text('Shirts'));
    await tester.pump();
    expect(selected.last, ['shirts']);
    expect(tester.getSemantics(find.bySemanticsLabel('Shirts')), isSemantics(isSelected: true));
    await tester.tap(find.text('Shirts'));
    expect(selected.last, isEmpty);
    await tester.tap(find.text('Shoes'));
    expect(selected, hasLength(2), reason: 'a disabled node is not selected');
    semantics.dispose();
  });

  testWidgets('tree: a check reaches the children and leaves the parent half', (tester) async {
    final semantics = tester.ensureSemantics();
    final checked = <List<String>>[];
    await pumpIspa(tester, ITree<String>(nodes: _tree, checkable: true, defaultExpandAll: true, onCheck: (keys, _) => checked.add(keys)));
    await tester.tap(find.text('Clothing'));
    await tester.pump();
    // The disabled child keeps its state.
    expect(checked.last, ['shirts']);
    expect(tester.getSemantics(find.bySemanticsLabel('Clothing')), isSemantics(isCheckStateMixed: true));
    expect(tester.getSemantics(find.bySemanticsLabel('Shirts')), isSemantics(isChecked: true));
    semantics.dispose();
  });

  testWidgets('tree: with onSelect the box checks and the row selects', (tester) async {
    final log = <String>[];
    await pumpIspa(
      tester,
      ITree<String>(
        nodes: _tree,
        checkable: true,
        onSelect: (keys, _) => log.add('select $keys'),
        onCheck: (keys, _) => log.add('check $keys'),
      ),
    );
    await tester.tap(find.byType(IspaCheckMark).last);
    await tester.tap(find.text('Home'));
    expect(log, ['check [home]', 'select [home]']);
  });

  testWidgets('tree: loads once, and closes again when the load fails', (tester) async {
    var calls = 0;
    var fail = true;
    var nodes = const [ITreeNode<int>(key: 1, title: 'Archive')];
    late StateSetter rebuild;
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) {
          rebuild = setState;
          return ITree<int>(
            nodes: nodes,
            loadData: (node) async {
              calls++;
              await Future<void>.delayed(const Duration(milliseconds: 100));
              if (fail) throw StateError('offline');
              rebuild(
                () => nodes = const [
                  ITreeNode<int>(
                    key: 1,
                    title: 'Archive',
                    children: [ITreeNode(key: 2, title: 'Invoices')],
                  ),
                ],
              );
            },
          );
        },
      ),
    );
    final arrow = find.byType(IspaPressable).first;
    await tester.tap(arrow);
    await tester.pump(const Duration(milliseconds: 20));
    await tester.tap(arrow);
    expect(calls, 1, reason: 'a busy node ignores the arrow');
    await tester.pump(const Duration(milliseconds: 200));
    await tester.pumpAndSettle();
    final semantics = tester.ensureSemantics();
    await tester.pump();
    expect(tester.getSemantics(find.bySemanticsLabel('Archive')), isSemantics(hasExpandedState: true, isExpanded: false));
    semantics.dispose();

    fail = false;
    await tester.tap(arrow);
    await tester.pump(const Duration(milliseconds: 200));
    await tester.pumpAndSettle();
    expect(calls, 2);
    expect(find.text('Invoices'), findsOneWidget);
  });

  testWidgets('tree: the arrow keys move and open, Space checks', (tester) async {
    final checked = <List<String>>[];
    await pumpIspa(tester, ITree<String>(nodes: _tree, checkable: true, onCheck: (keys, _) => checked.add(keys)));
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    await tester.pumpAndSettle();
    expect(find.text('Shirts'), findsOneWidget);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    expect(checked.last, ['shirts']);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
    await tester.pumpAndSettle();
    expect(find.text('Shirts'), findsNothing);
  });

  testWidgets('tree: accessible', (tester) async {
    const deep = [
      ITreeNode(
        key: 0,
        title: 'Catalogue of the whole shop',
        children: [
          ITreeNode(
            key: 1,
            title: 'Seasonal collections',
            children: [
              ITreeNode(
                key: 2,
                title: 'Summer',
                children: [
                  ITreeNode(
                    key: 3,
                    title: 'Beachwear',
                    children: [
                      ITreeNode(
                        key: 4,
                        title: 'Accessories',
                        children: [
                          ITreeNode(
                            key: 5,
                            title: 'Sunglasses',
                            children: [ITreeNode(key: 6, title: 'Polarised')],
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ];
    await expectAccessible(
      tester,
      () => const Column(
        children: [
          ITree<int>(
            nodes: deep,
            defaultExpandAll: true,
            checkable: true,
            showLine: true,
            initialSelectedKeys: [1],
            initialCheckedKeys: [2],
          ),
          ITree<String>(nodes: _tree, blockNode: true, initialExpandedKeys: ['clothing'], initialSelectedKeys: ['shirts']),
        ],
      ),
    );
  });

  testWidgets('table: a header sorts up, down, then not at all, and says what comes next', (tester) async {
    final semantics = tester.ensureSemantics();
    final sorts = <ITableSort?>[];
    await pumpIspa(tester, _table(onSort: sorts.add));
    Finder header() => find.bySemanticsLabel('Stock');
    expect(tester.getSemantics(header()), isSemantics(isHeader: true, hint: 'Click to sort ascending'));
    await tester.tap(find.text('Stock'));
    await tester.pump();
    expect(_y(tester, 'Apron'), lessThan(_y(tester, 'Mug')));
    expect(_y(tester, 'Mug'), lessThan(_y(tester, 'Tote')));
    expect(tester.getSemantics(header()), isSemantics(hint: 'Click to sort descending'));
    await tester.tap(find.text('Stock'));
    await tester.pump();
    expect(_y(tester, 'Tote'), lessThan(_y(tester, 'Mug')));
    await tester.tap(find.text('Stock'));
    await tester.pump();
    expect(_y(tester, 'Mug'), lessThan(_y(tester, 'Apron')));
    expect(sorts, [(column: 'Stock', order: SortOrder.ascend), (column: 'Stock', order: SortOrder.descend), null]);
    semantics.dispose();
  });

  testWidgets('table: selection by box and by the page, and a press on a row is another thing', (tester) async {
    for (final layout in [ITableLayout.table, ITableLayout.cards]) {
      final chosen = <List<Object>>[];
      final opened = <String>[];
      await pumpIspa(
        tester,
        KeyedSubtree(
          key: ValueKey(layout),
          child: _table(
            layout: layout,
            selectable: true,
            onSelectionChanged: (keys, rows) => chosen.add(keys),
            onRowPressed: (row) => opened.add(row.name),
          ),
        ),
      );
      // The first box is the one of the page.
      await tester.tap(find.byType(IspaCheckMark).at(2));
      await tester.pump();
      expect(chosen.last, ['Apron']);
      await tester.tap(find.byType(IspaCheckMark).first);
      await tester.pump();
      expect(chosen.last, ['Apron', 'Mug', 'Tote']);
      await tester.tap(find.byType(IspaCheckMark).first);
      expect(chosen.last, isEmpty);
      expect(opened, isEmpty);
      await tester.tap(find.text('Tote'));
      expect(opened, ['Tote']);
    }
  });

  testWidgets('table: auto takes cards on a phone, and pages cut the data', (tester) async {
    await pumpIspa(tester, _table(layout: ITableLayout.auto, pageSize: 2));
    expect(find.text('Product'), findsNWidgets(2), reason: 'a label on each card');
    expect(find.text('Tote'), findsNothing);
    await pumpIspa(tester, _table(layout: ITableLayout.auto), size: const Size(700, 800));
    expect(find.text('Product'), findsOneWidget);
  });

  testWidgets('table: a fixed first column stays while the others scroll', (tester) async {
    await pumpIspa(tester, _table(fixedFirst: true, width: 300), textDirection: TextDirection.rtl);
    final right = tester.getTopRight(find.text('Mug')).dx;
    await tester.drag(find.byType(SingleChildScrollView).last, const Offset(150, 0));
    await tester.pumpAndSettle();
    expect(tester.getTopRight(find.text('Mug')).dx, moreOrLessEquals(right, epsilon: 1));
    await pumpIspa(tester, const SizedBox());
    await pumpIspa(tester, _table(fixedFirst: true, width: 300));
    final name = tester.getTopLeft(find.text('Mug')).dx;
    final stock = tester.getTopLeft(find.text('12')).dx;
    await tester.drag(find.byType(SingleChildScrollView).last, const Offset(-150, 0));
    await tester.pumpAndSettle();
    expect(tester.getTopLeft(find.text('Mug')).dx, moreOrLessEquals(name, epsilon: 1));
    expect(tester.getTopLeft(find.text('12')).dx, lessThan(stock - 100));
  });

  testWidgets('table: empty and loading', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpIspa(tester, _table(data: const []));
    expect(find.text('Nothing here yet'), findsOneWidget);
    await pumpIspa(tester, _table(data: const [], loading: true), reducedMotion: true);
    expect(find.text('Nothing here yet'), findsNothing);
    expect(find.bySemanticsLabel('Loading'), findsOneWidget);
    semantics.dispose();
  });

  testWidgets('table: accessible', (tester) async {
    await expectAccessible(
      tester,
      () => Column(
        children: [
          _table(selectable: true, onRowPressed: (_) {}),
          _table(layout: ITableLayout.cards, selectable: true, onRowPressed: (_) {}, pageSize: 2),
          _table(data: const []),
        ],
      ),
    );
  });
}
