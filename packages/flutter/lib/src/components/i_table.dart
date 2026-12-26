import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../core/table.dart';
import '../foundation/check_mark.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/ring.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_pagination.dart';

export '../core/table.dart' show SortOrder;

/// The two faces of a table. [auto] takes [cards] where the table is less than 600 wide.
enum ITableLayout { auto, table, cards }

/// One column of an [ITable].
class ITableColumn<T> {
  const ITableColumn({
    required this.title,
    this.key,
    this.text,
    this.builder,
    this.width,
    this.flex = 1,
    this.align = TextAlign.start,
    this.sorter,
    this.serverSort = false,
    this.fixed = false,
  }) : assert(text != null || builder != null, 'A column needs a text or a builder.');

  final String title;

  /// Names the column in [ITable.onSort]; left out, the title does.
  final String? key;

  /// The value of a cell.
  final String Function(T row)? text;

  /// Draws a cell in the place of [text].
  final Widget Function(BuildContext context, T row)? builder;

  /// A fixed width. Without one the column shares what is left, by [flex].
  final double? width;
  final int flex;

  /// [TextAlign.end] also gives numbers figures of one width.
  final TextAlign align;

  /// Sorts the rows of the table.
  final int Function(T a, T b)? sorter;

  /// The header only reports a sort, for an app whose server sorts.
  final bool serverSort;

  /// The first column stays when the table scrolls sideways.
  final bool fixed;

  String get _key => key ?? title;
  bool get _sorts => sorter != null || serverSort;
}

/// The sorted column and its direction.
typedef ITableSort = ({String column, SortOrder order});

/// Table of records from a list of columns, with sorting by a press on a header, row selection, pages, a loading ring and an empty state.
///
/// It draws every row of one page inside the scrolling page around it, so long data belongs in pages, or in a table that [scrolls]. Below
/// 600 wide the rows are cards of labels and values; these have no headers and so no sorting. Use [ITableLayout.table] where sorting
/// matters on a phone.
///
/// Contract: packages/contracts/components/table.md
class ITable<T> extends StatefulWidget {
  const ITable({
    super.key,
    required this.columns,
    required this.data,
    this.rowKey,
    this.layout = ITableLayout.auto,
    this.size = IspaSize.base,
    this.loading = false,
    this.fixedFirst = false,
    this.scrolls = false,
    this.selectable = false,
    this.selectedKeys,
    this.initialSelectedKeys = const [],
    this.onSelectionChanged,
    this.initialSort,
    this.onSort,
    this.pageSize = 10,
    this.total,
    this.page,
    this.initialPage = 1,
    this.onPageChanged,
    this.onRowPressed,
  });

  final List<ITableColumn<T>> columns;
  final List<T> data;

  /// Identifies a record. Set it when rows are selected, sorted or paged; without it the place over all pages is the key.
  final Object Function(T row)? rowKey;
  final ITableLayout layout;

  /// The room in the cells: `xs` and `sm` are the small table of the contract, `base` the middle one, the others the large one.
  final IspaSize size;
  final bool loading;
  final bool fixedFirst;

  /// The rows scroll by themselves under a header that stays, and only those in sight are built. The table takes the height that its parent
  /// gives it, so it stands in an [Expanded] or a [SizedBox], not in another list. For all records in one list, set [pageSize] to 0 too.
  final bool scrolls;

  /// A checkbox on every row and one for the page.
  final bool selectable;

  /// The app's choice, or null to keep it in the table. It may hold keys of other pages.
  final List<Object>? selectedKeys;
  final List<Object> initialSelectedKeys;
  final void Function(List<Object> keys, List<T> rows)? onSelectionChanged;
  final ITableSort? initialSort;

  /// Null means no sorting.
  final ValueChanged<ITableSort?>? onSort;

  /// Records on a page; 0 shows them all.
  final int pageSize;

  /// All records on the server, when [data] is one page of it.
  final int? total;
  final int? page;
  final int initialPage;
  final ValueChanged<int>? onPageChanged;
  final ValueChanged<T>? onRowPressed;

  @override
  State<ITable<T>> createState() => _ITableState<T>();
}

// The narrowest share of a column without a width, and the column of the checkboxes.
const double _unit = 104;
const double _choice = 56;

class _ITableState<T> extends State<ITable<T>> {
  late List<Object> _selected = [...widget.initialSelectedKeys];
  late ITableSort? _sort = widget.initialSort;
  late int _page = widget.initialPage;
  final _across = ScrollController();

  // Of the last build: every record with its key.
  Map<T, Object> _keys = {};

  List<Object> get _chosen => widget.selectedKeys ?? _selected;

  @override
  void dispose() {
    _across.dispose();
    super.dispose();
  }

  void _select(List<Object> keys) {
    setState(() => _selected = keys);
    final chosen = keys.toSet();
    widget.onSelectionChanged?.call(keys, [
      for (final row in widget.data)
        if (chosen.contains(_keys[row])) row,
    ]);
  }

  void _toggle(Object key) => _select(_chosen.contains(key) ? ([..._chosen]..remove(key)) : [..._chosen, key]);

  void _sortBy(ITableColumn<T> column) {
    final order = nextSortOrder(_sort?.column == column._key ? _sort!.order : null);
    final sort = order == null ? null : (column: column._key, order: order);
    setState(() => _sort = sort);
    widget.onSort?.call(sort);
  }

  EdgeInsets get _padding => switch (widget.size) {
    IspaSize.xs || IspaSize.sm => const EdgeInsets.all(8),
    IspaSize.base => const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
    IspaSize.md || IspaSize.lg => const EdgeInsets.all(16),
  };

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final total = widget.total ?? widget.data.length;
    final size = widget.pageSize;
    final pages = size <= 0 ? 1 : math.max(1, (total / size).ceil());
    final current = (widget.page ?? _page).clamp(1, pages);
    // A server page starts further on than its records.
    final before = total > widget.data.length ? (current - 1) * size : 0;
    _keys = Map<T, Object>.identity();
    for (final (i, row) in widget.data.indexed) {
      _keys[row] = widget.rowKey?.call(row) ?? before + i;
    }
    final sorter = widget.columns.where((column) => column._key == _sort?.column).firstOrNull?.sorter;
    final rows = pageRecords(
      sortRecords(widget.data, sorter, _sort?.order),
      size <= 0 ? null : PageState(current: current, pageSize: size, total: widget.total),
    );
    final pageKeys = [for (final row in rows) _keys[row]!];
    final chosen = _chosen.toSet();
    final marked = pageKeys.where(chosen.contains).length;
    final bool? all = marked == 0 ? false : (marked == pageKeys.length ? true : null);
    void selectAll() {
      final on = pageKeys.toSet();
      _select(
        all == true ? [..._chosen.where((key) => !on.contains(key))] : [..._chosen, ...pageKeys.where((key) => !chosen.contains(key))],
      );
    }

    final Widget body = LayoutBuilder(
      builder: (context, constraints) {
        final cards = widget.layout == ITableLayout.cards || (widget.layout == ITableLayout.auto && constraints.maxWidth < 600);
        return cards
            ? _cards(context, current, rows, chosen, all, pageKeys.isEmpty ? null : selectAll)
            : _table(context, current, constraints.maxWidth, rows, chosen, all, pageKeys.isEmpty ? null : selectAll);
      },
    );

    return Column(
      mainAxisSize: widget.scrolls ? MainAxisSize.max : MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _filling(
          Stack(
            fit: widget.scrolls ? StackFit.expand : StackFit.loose,
            children: [
              body,
              if (widget.loading)
                Positioned.fill(
                  child: ColoredBox(
                    color: colors.surface.withValues(alpha: 0.6),
                    child: Center(
                      child: Semantics(
                        container: true,
                        liveRegion: true,
                        label: texts('ispa.spin.loading', 'Loading'),
                        child: IspaRing(size: 28, color: colors.primaryInk),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
        if (size > 0 && total > size)
          Padding(
            padding: const EdgeInsets.only(top: 16),
            child: Align(
              alignment: AlignmentDirectional.centerEnd,
              child: IPagination(
                current: current,
                pageSize: size,
                total: total,
                onChanged: (page) {
                  setState(() => _page = page);
                  widget.onPageChanged?.call(page);
                },
              ),
            ),
          ),
      ],
    );
  }

  /// What takes the height that is left, in a table that scrolls.
  Widget _filling(Widget child) => widget.scrolls ? Expanded(child: child) : child;

  /// The rows, in a list of their own when the table scrolls. A list belongs to one page, so that the next page begins at the top.
  List<Widget> _list(int page, List<T> rows, Widget Function(T row) draw, {double gap = 0}) => widget.scrolls
      ? [
          Expanded(
            child: ListView.separated(
              key: ValueKey(page),
              padding: EdgeInsets.zero,
              itemCount: rows.length,
              itemBuilder: (_, i) => draw(rows[i]),
              separatorBuilder: (_, _) => SizedBox(height: gap),
            ),
          ),
        ]
      : [for (final row in rows) draw(row)];

  Widget _empty(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final empty = Container(
      constraints: const BoxConstraints(minHeight: 150),
      padding: const EdgeInsets.all(24),
      alignment: Alignment.center,
      // While the first records load there is nothing to say yet.
      child: widget.loading
          ? null
          : Column(
              mainAxisSize: MainAxisSize.min,
              spacing: 8,
              children: [
                IIcon(IspaIcons.list, size: 32, color: theme.colors.inkFaint),
                Text(
                  texts('ispa.empty.title', 'Nothing here yet'),
                  textAlign: TextAlign.center,
                  style: theme.text(15, color: theme.colors.inkMuted),
                ),
              ],
            ),
    );
    return widget.scrolls ? SingleChildScrollView(child: empty) : empty;
  }

  Widget _cell(BuildContext context, ITableColumn<T> column, T row, TextAlign align) {
    if (column.builder case final builder?) return builder(context, row);
    final theme = IspaTheme.of(context);
    return Text(
      column.text!(row),
      textAlign: align,
      style: theme.text(15, height: 1.4, tabular: column.align == TextAlign.end),
    );
  }

  /// The checkbox of a row, or of the page.
  Widget _box({required bool? checked, required String label, String? value, required VoidCallback? onPressed}) => Semantics(
    container: true,
    enabled: onPressed != null,
    checked: checked ?? false,
    mixed: checked == null,
    label: label,
    value: value,
    child: IspaPressable(
      onPressed: onPressed,
      enabled: onPressed != null,
      builder: (context, state) =>
          IspaCheckMark(checked: checked, enabled: onPressed != null, active: state.active, focused: state.focused),
    ),
  );

  Widget _rowBox(Object key, T row, bool selected) => _box(
    checked: selected,
    label: IspaTheme.textsOf(context)('ispa.table.selectRow', 'Select row'),
    value: widget.columns.firstOrNull?.text?.call(row),
    onPressed: () => _toggle(key),
  );

  // A row or a card that opens its record.
  Widget _pressable(T row, {required Widget Function(bool active) builder}) {
    final press = widget.onRowPressed;
    if (press == null) return builder(false);
    return Semantics(
      container: true,
      button: true,
      child: IspaPressable(
        onPressed: () => press(row),
        builder: (context, state) => IspaFocusRing(visible: state.focused, radius: 6, gap: -3, child: builder(state.active)),
      ),
    );
  }

  Widget _cards(BuildContext context, int page, List<T> rows, Set<Object> chosen, bool? all, VoidCallback? selectAll) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    if (rows.isEmpty) return _empty(context);
    Widget card(T row) => Builder(
      key: ValueKey(_keys[row]),
      builder: (context) {
        final key = _keys[row]!;
        final selected = widget.selectable && chosen.contains(key);
        final values = _pressable(
          row,
          builder: (active) => Container(
            constraints: const BoxConstraints(minHeight: 48),
            padding: EdgeInsetsDirectional.fromSTEB(widget.selectable ? 4 : 12, 12, 12, 12),
            color: active ? colors.ink.withValues(alpha: 0.05) : null,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 6,
              children: [
                for (final column in widget.columns)
                  Wrap(
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 12,
                    children: [
                      Text(column.title, style: theme.text(14, height: 1.5, color: colors.inkMuted)),
                      _cell(context, column, row, TextAlign.start),
                    ],
                  ),
              ],
            ),
          ),
        );
        return Semantics(
          container: true,
          explicitChildNodes: widget.selectable,
          selected: widget.selectable ? selected : null,
          child: Container(
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: selected ? Color.alphaBlend(colors.primarySoft, colors.surface) : colors.surface,
              borderRadius: BorderRadius.circular(theme.cardRadius),
            ),
            foregroundDecoration: BoxDecoration(
              border: Border.all(color: selected ? colors.primary : colors.border),
              borderRadius: BorderRadius.circular(theme.cardRadius),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (widget.selectable) _rowBox(key, row, selected),
                Expanded(child: values),
              ],
            ),
          ),
        );
      },
    );

    return Column(
      mainAxisSize: widget.scrolls ? MainAxisSize.max : MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        if (widget.selectable)
          Row(
            children: [
              _box(checked: all, label: texts('ispa.table.selectAll', 'Select all'), onPressed: selectAll),
              Expanded(
                child: ExcludeSemantics(
                  child: Text(texts('ispa.table.selectAll', 'Select all'), style: theme.text(15, color: colors.inkMuted)),
                ),
              ),
            ],
          ),
        ..._list(page, rows, card, gap: 8),
      ],
    );
  }

  Widget _table(BuildContext context, int page, double available, List<T> rows, Set<Object> chosen, bool? all, VoidCallback? selectAll) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    // Large text makes the columns wider, not only taller.
    final scale = math.max(1.0, MediaQuery.textScalerOf(context).scale(15) / 15);
    final box = widget.selectable ? _choice : 0.0;
    var fixed = box;
    var shares = 0;
    for (final column in widget.columns) {
      if (column.width case final width?) {
        fixed += width * scale;
      } else {
        shares += column.flex;
      }
    }
    final unit = shares == 0 ? 0.0 : math.max(_unit * scale, (available - fixed) / shares);
    final widths = [for (final column in widget.columns) column.width == null ? unit * column.flex : column.width! * scale];
    final width = math.max(available, widths.fold(box, (sum, each) => sum + each));
    final sticky = widths.isNotEmpty && width > available && (widget.fixedFirst || widget.columns.first.fixed);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final headFill = Color.alphaBlend(colors.ink.withValues(alpha: 0.03), colors.surface);
    final line = BorderSide(color: colors.border);

    // With a fixed column the box and that column are one part, which stays at the start and is painted over the others.
    Widget strip(List<Widget> cells, Color fill) {
      if (!sticky) return Row(children: cells);
      final count = widget.selectable ? 2 : 1;
      final stays = AnimatedBuilder(
        animation: _across,
        builder: (context, child) {
          final offset = _across.hasClients ? _across.offset : 0.0;
          return Transform.translate(
            offset: Offset(rtl ? -offset : offset, 0),
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: fill,
                border: offset > 0 ? BorderDirectional(end: BorderSide(color: colors.borderStrong)) : null,
              ),
              child: child,
            ),
          );
        },
        child: Row(mainAxisSize: MainAxisSize.min, children: cells.sublist(0, count)),
      );
      // A row laid out from the other side paints its first cell, at the start, last.
      return IntrinsicHeight(
        child: Row(
          textDirection: rtl ? TextDirection.ltr : TextDirection.rtl,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [...cells.sublist(count).reversed, stays],
        ),
      );
    }

    Widget head(ITableColumn<T> column, double width) {
      final order = _sort?.column == column._key ? _sort!.order : null;
      final end = column.align == TextAlign.end;
      final center = column.align == TextAlign.center;
      final title = Text(
        column.title,
        textAlign: column.align,
        style: theme.text(14, weight: FontWeight.w600, height: 1.4),
      );
      final alignment = end ? AlignmentDirectional.centerEnd : (center ? AlignmentDirectional.center : AlignmentDirectional.centerStart);
      if (!column._sorts) {
        return SizedBox(
          width: width,
          child: Semantics(
            container: true,
            header: true,
            child: Padding(
              padding: _padding,
              child: Align(alignment: alignment, heightFactor: 1, child: title),
            ),
          ),
        );
      }
      // What the next press does also tells how the column is sorted now.
      final hint = switch (nextSortOrder(order)) {
        SortOrder.ascend => texts('ispa.table.sortAsc', 'Click to sort ascending'),
        SortOrder.descend => texts('ispa.table.sortDesc', 'Click to sort descending'),
        null => texts('ispa.table.cancelSort', 'Click to cancel sorting'),
      };
      return SizedBox(
        width: width,
        child: Semantics(
          container: true,
          header: true,
          button: true,
          hint: hint,
          child: IspaPressable(
            onPressed: () => _sortBy(column),
            builder: (context, state) => IspaFocusRing(
              visible: state.focused,
              radius: 4,
              gap: -3,
              child: Container(
                constraints: const BoxConstraints(minHeight: 48),
                padding: _padding,
                color: colors.ink.withValues(alpha: state.active ? 0.06 : (order == null ? 0 : 0.04)),
                child: Row(
                  mainAxisAlignment: end ? MainAxisAlignment.end : (center ? MainAxisAlignment.center : MainAxisAlignment.start),
                  spacing: 4,
                  children: [
                    Flexible(child: title),
                    IIcon(
                      order == null ? IspaIcons.sort : (order == SortOrder.ascend ? IspaIcons.arrowUp : IspaIcons.arrowDown),
                      size: 14,
                      color: order == null ? colors.inkFaint : colors.primaryInk,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    }

    Widget record(T row) {
      final key = _keys[row]!;
      final selected = widget.selectable && chosen.contains(key);
      final fill = selected ? Color.alphaBlend(colors.primarySoft, colors.surface) : colors.surface;
      return KeyedSubtree(
        key: ValueKey(key),
        child: Semantics(
          container: true,
          selected: widget.selectable ? selected : null,
          child: _pressable(
            row,
            builder: (active) {
              final shown = active ? Color.alphaBlend(colors.ink.withValues(alpha: 0.05), fill) : fill;
              return Container(
                constraints: BoxConstraints(minHeight: widget.selectable || widget.onRowPressed != null ? 48 : 0),
                decoration: BoxDecoration(
                  color: shown,
                  border: Border(bottom: line),
                ),
                child: strip([
                  if (widget.selectable)
                    SizedBox(
                      width: _choice,
                      child: Center(child: _rowBox(key, row, selected)),
                    ),
                  for (final (i, column) in widget.columns.indexed)
                    SizedBox(
                      width: widths[i],
                      child: Padding(
                        padding: _padding,
                        child: Align(
                          alignment: switch (column.align) {
                            TextAlign.end => AlignmentDirectional.centerEnd,
                            TextAlign.center => AlignmentDirectional.center,
                            _ => AlignmentDirectional.centerStart,
                          },
                          heightFactor: 1,
                          child: _cell(context, column, row, column.align),
                        ),
                      ),
                    ),
                ], shown),
              );
            },
          ),
        ),
      );
    }

    final header = Container(
      decoration: BoxDecoration(
        color: headFill,
        border: Border(bottom: line),
      ),
      child: strip([
        if (widget.selectable)
          SizedBox(
            width: _choice,
            child: Center(
              child: _box(checked: all, label: texts('ispa.table.selectAll', 'Select all'), onPressed: selectAll),
            ),
          ),
        for (final (i, column) in widget.columns.indexed) head(column, widths[i]),
      ], headFill),
    );

    final across = SingleChildScrollView(
      controller: _across,
      scrollDirection: Axis.horizontal,
      child: SizedBox(
        width: width,
        child: Column(
          mainAxisSize: widget.scrolls && rows.isNotEmpty ? MainAxisSize.max : MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [header, if (rows.isNotEmpty) ..._list(page, rows, record)],
        ),
      ),
    );
    return ColoredBox(
      color: colors.surface,
      child: Column(
        mainAxisSize: widget.scrolls ? MainAxisSize.max : MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: rows.isEmpty ? [across, _filling(_empty(context))] : [_filling(across)],
      ),
    );
  }
}
