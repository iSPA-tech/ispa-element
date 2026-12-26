import 'package:flutter/services.dart';
import 'package:ispa_element/src/components/i_pagination.dart';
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
  bool scrolls = false,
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
  scrolls: scrolls,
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

List<ITreeNode<int>> _many(int count) => [for (var i = 0; i < count; i++) ITreeNode(key: i, title: 'Node $i')];

/// The texts that are built again by what [act] does, until everything stands still.
Future<Set<String>> _builtBy(WidgetTester tester, Future<void> Function() act) async {
  final built = <String>{};
  debugOnRebuildDirtyWidget = (element, _) {
    if (element.widget case Text(:final data?)) built.add(data);
  };
  try {
    await act();
    await tester.pumpAndSettle();
  } finally {
    debugOnRebuildDirtyWidget = null;
  }
  return built;
}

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

  testWidgets('tree: a press builds only the rows that it changes', (tester) async {
    await pumpIspa(tester, ITree<int>(nodes: _many(12)));
    expect(await _builtBy(tester, () => tester.tap(find.text('Node 3'))), {'Node 3'});
    expect(await _builtBy(tester, () => tester.tap(find.text('Node 5'))), {'Node 3', 'Node 5'});

    // The same when the app keeps the choice and makes its nodes in build.
    var chosen = <int>[3];
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) =>
            ITree<int>(nodes: _many(12), selectedKeys: chosen, onSelect: (keys, _) => setState(() => chosen = keys)),
      ),
    );
    expect(await _builtBy(tester, () => tester.tap(find.text('Node 5'))), {'Node 3', 'Node 5'});
    expect(chosen, [5]);
  });

  testWidgets('tree: a row shows what the app changes', (tester) async {
    var word = 'Node';
    var nodes = const [ITreeNode<int>(key: 1, title: 'One')];
    var own = false;
    late StateSetter change;
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) {
          change = setState;
          return ITree<int>(nodes: nodes, checkable: own, titleBuilder: own ? (context, node) => Text('$word ${node.key}') : null);
        },
      ),
    );
    change(() => nodes = const [ITreeNode<int>(key: 1, title: 'First')]);
    await tester.pump();
    expect(find.text('First'), findsOneWidget);
    change(() => own = true);
    await tester.pump();
    expect(find.text('Node 1'), findsOneWidget);
    expect(find.byType(IspaCheckMark), findsOneWidget);
    change(() => word = 'Leaf');
    await tester.pump();
    expect(find.text('Leaf 1'), findsOneWidget);
    // Children that came after the row was built are checked with it.
    change(
      () => nodes = const [
        ITreeNode<int>(
          key: 1,
          title: 'First',
          children: [ITreeNode(key: 2, title: 'Second')],
        ),
      ],
    );
    await tester.pump();
    await tester.tap(find.byType(IspaCheckMark).first);
    await tester.tap(find.byType(IspaPressable).first);
    await tester.pumpAndSettle();
    expect(tester.widget<IspaCheckMark>(find.byType(IspaCheckMark).last).checked, isTrue);
  });

  testWidgets('tree: a long one that scrolls builds what is in sight and reaches the rest', (tester) async {
    final selected = <List<int>>[];
    await pumpIspa(
      tester,
      SizedBox(
        height: 400,
        child: ITree<int>(scrolls: true, nodes: _many(500), onSelect: (keys, _) => selected.add(keys)),
      ),
    );
    expect(tester.widgetList(find.byType(Text, skipOffstage: false)).length, lessThan(30));
    await tester.tap(find.text('Node 2'));
    await tester.fling(find.byType(ITree<int>), const Offset(0, -3000), 8000);
    await tester.pumpAndSettle();
    expect(find.text('Node 2'), findsNothing);
    await tester.scrollUntilVisible(find.text('Node 499'), 2000, scrollable: find.byType(Scrollable).last);
    await tester.tap(find.text('Node 499'));
    expect(selected, [
      [2],
      [499],
    ]);
  });

  testWidgets('tree: the keys go through a long one that scrolls, and Tab finds it wherever it stands', (tester) async {
    final selected = <List<int>>[];
    await pumpIspa(
      tester,
      SizedBox(
        height: 400,
        child: ITree<int>(scrolls: true, nodes: _many(500), onSelect: (keys, _) => selected.add(keys)),
      ),
    );
    Future<void> press(LogicalKeyboardKey key) async {
      await tester.sendKeyEvent(key);
      await tester.pumpAndSettle();
    }

    await press(LogicalKeyboardKey.tab);
    await press(LogicalKeyboardKey.end);
    await press(LogicalKeyboardKey.enter);
    expect(selected.last, [499]);
    await press(LogicalKeyboardKey.arrowUp);
    await press(LogicalKeyboardKey.enter);
    expect(selected.last, [498]);
    await press(LogicalKeyboardKey.home);
    await press(LogicalKeyboardKey.enter);
    expect(selected.last, [0]);
    for (var i = 0; i < 20; i++) {
      await press(LogicalKeyboardKey.arrowDown);
    }
    await press(LogicalKeyboardKey.enter);
    expect(selected.last, [20]);

    // The row with the focus scrolls away.
    await tester.fling(find.byType(ITree<int>), const Offset(0, -3000), 8000);
    await tester.pumpAndSettle();
    expect(find.text('Node 20'), findsNothing);
    await press(LogicalKeyboardKey.tab);
    await press(LogicalKeyboardKey.enter);
    expect(selected.last.single, greaterThan(20));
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

  testWidgets('table: a long one that scrolls builds what is in sight, under a header that stays, and reaches the rest', (tester) async {
    final many = [for (var i = 0; i < 500; i++) (name: 'Item $i', stock: i)];
    for (final layout in [ITableLayout.table, ITableLayout.cards]) {
      final chosen = <List<Object>>[];
      await pumpIspa(
        tester,
        SizedBox(
          key: ValueKey(layout),
          height: 400,
          child: _table(
            layout: layout,
            scrolls: true,
            fixedFirst: true,
            width: 300,
            data: many,
            pageSize: 0,
            selectable: true,
            onSelectionChanged: (keys, _) => chosen.add(keys),
          ),
        ),
      );
      expect(tester.getSize(find.byType(ITable<_Product>)).height, 400);
      expect(tester.widgetList(find.byType(IspaCheckMark, skipOffstage: false)).length, lessThan(30));
      final all = tester.getCenter(find.byType(IspaCheckMark).first);
      await tester.tap(find.byType(IspaCheckMark).at(1));
      await tester.pump();
      expect(chosen.last, ['Item 0']);
      final down = find.byWidgetPredicate((widget) => widget is Scrollable && widget.axisDirection == AxisDirection.down).last;
      await tester.scrollUntilVisible(find.text('Item 499'), 2000, scrollable: down);
      await tester.pump();
      expect(find.text('Item 0'), findsNothing);
      expect(tester.getCenter(find.byType(IspaCheckMark).first), all, reason: 'the box of the page stays');
      await tester.tap(find.byType(IspaCheckMark).first);
      await tester.pump();
      expect(chosen.last, hasLength(500));
    }
  });

  testWidgets('table: one that scrolls keeps its pages below and begins each at the top', (tester) async {
    final many = [for (var i = 0; i < 60; i++) (name: 'Item $i', stock: i)];
    await pumpIspa(tester, SizedBox(height: 500, child: _table(scrolls: true, data: many, pageSize: 30)));
    expect(tester.getRect(find.byType(IPagination)).bottom, lessThanOrEqualTo(tester.getRect(find.byType(ITable<_Product>)).bottom));
    final down = find.byWidgetPredicate((widget) => widget is Scrollable && widget.axisDirection == AxisDirection.down).last;
    await tester.scrollUntilVisible(find.text('Item 29'), 400, scrollable: down);
    await tester.tap(find.descendant(of: find.byType(IPagination), matching: find.text('2')));
    await tester.pumpAndSettle();
    expect(find.text('Item 30'), findsOneWidget);
    // Nothing and the first load stand in the same place.
    for (final loading in [false, true]) {
      await pumpIspa(
        tester,
        SizedBox(
          height: 300,
          child: _table(scrolls: true, data: const [], loading: loading, layout: loading ? ITableLayout.cards : ITableLayout.table),
        ),
        reducedMotion: true,
        textScale: 2,
      );
      expect(find.text('Nothing here yet'), loading ? findsNothing : findsOneWidget);
    }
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
