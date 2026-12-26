import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/tree.dart';
import '../foundation/check_mark.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/ring.dart';
import '../theme/theme.dart';

/// One node of an [ITree].
class ITreeNode<K> {
  const ITreeNode({required this.key, required this.title, this.children = const [], this.disabled = false, this.isLeaf, this.data});

  /// Identifies the node in the whole tree.
  final K key;
  final String title;
  final List<ITreeNode<K>> children;

  /// It can be opened, but not selected or checked, and a check of its parent leaves it as it is.
  final bool disabled;

  /// True never loads children. False makes it a parent before it has any.
  final bool? isLeaf;

  /// Whatever the app keeps with the node.
  final Object? data;
}

/// A node that opened or closed.
typedef ITreeExpandInfo<K> = ({bool expanded, ITreeNode<K> node});

/// A node that was selected or given up, and everything that is selected now.
typedef ITreeSelectInfo<K> = ({bool selected, ITreeNode<K> node, List<ITreeNode<K>> selectedNodes});

/// A node that was checked or unchecked, and everything that is checked now.
typedef ITreeCheckInfo<K> = ({bool checked, ITreeNode<K> node, List<ITreeNode<K>> checkedNodes});

/// Expandable list of nested nodes, with selection, optional checkboxes, connecting lines and children that load when a node opens.
///
/// A press on the arrow opens a node. A press on the rest of its row selects it, or checks it when the tree is [checkable] and there is no
/// [onSelect].
///
/// It is as high as its rows and stands inside the scrolling page around it. A long tree is lighter with [scrolls].
///
/// Contract: packages/contracts/components/tree.md
class ITree<K> extends StatefulWidget {
  const ITree({
    super.key,
    required this.nodes,
    this.blockNode = false,
    this.showLine = false,
    this.scrolls = false,
    this.defaultExpandAll = false,
    this.checkable = false,
    this.expandedKeys,
    this.selectedKeys,
    this.checkedKeys,
    this.initialExpandedKeys = const [],
    this.initialSelectedKeys = const [],
    this.initialCheckedKeys = const [],
    this.loadData,
    this.onExpand,
    this.onSelect,
    this.onCheck,
    this.titleBuilder,
  });

  final List<ITreeNode<K>> nodes;

  /// The colour of a selected or pressed row is as wide as the tree.
  final bool blockNode;
  final bool showLine;

  /// Scrolls by itself, and builds only the rows in sight. It takes the height that its parent gives it, so it stands in an [Expanded] or a
  /// [SizedBox], not in another list. Rows then come and go without a movement.
  final bool scrolls;

  /// Opens every node of the first data the tree gets.
  final bool defaultExpandAll;
  final bool checkable;

  /// Each of the three key lists is the app's or, when it is null, kept by the tree.
  final List<K>? expandedKeys;
  final List<K>? selectedKeys;
  final List<K>? checkedKeys;
  final List<K> initialExpandedKeys;
  final List<K> initialSelectedKeys;
  final List<K> initialCheckedKeys;

  /// Called once when a node without children opens. The app then passes [nodes] with the children. The node closes again on an error.
  final Future<void> Function(ITreeNode<K> node)? loadData;
  final void Function(List<K> keys, ITreeExpandInfo<K> info)? onExpand;
  final void Function(List<K> keys, ITreeSelectInfo<K> info)? onSelect;
  final void Function(List<K> keys, ITreeCheckInfo<K> info)? onCheck;

  /// Draws the title in the place of the text.
  final Widget Function(BuildContext context, ITreeNode<K> node)? titleBuilder;

  @override
  State<ITree<K>> createState() => _ITreeState<K>();
}

// A level moves a row this far; deeper than the last one it stays, so that a title keeps some width.
const double _indent = 20;
const int _maxIndent = 5;

class _ITreeState<K> extends State<ITree<K>> {
  late List<K> _expanded = [...widget.initialExpandedKeys];
  late List<K> _selected = [...widget.initialSelectedKeys];
  late List<K> _checked = [...widget.initialCheckedKeys];
  final Set<K> _loading = {};
  // Nodes that came back from a load without children.
  final Set<K> _loaded = {};
  final Map<K, FocusNode> _focus = {};
  final _scroll = ScrollController();
  bool _seeded = false;
  K? _focusKey;

  // Of the nodes that the app gave last.
  List<IspaTreeNode<K>> _roots = [];
  final Map<K, IspaTreeNode<K>> _byKey = {};
  // Of the last build, for the keyboard.
  List<IspaTreeRow<K>> _rows = [];
  // The rows as they were built, each with everything that it shows. A row that shows the same is not built again.
  final Map<K, (Record, Widget)> _built = {};

  List<K> get _expandedKeys => widget.expandedKeys ?? _expanded;
  List<K> get _selectedKeys => widget.selectedKeys ?? _selected;
  List<K> get _checkedKeys => widget.checkedKeys ?? _checked;

  @override
  void initState() {
    super.initState();
    _read();
  }

  @override
  void didUpdateWidget(ITree<K> old) {
    super.didUpdateWidget(old);
    // Only the app knows what its titles show.
    if (widget.titleBuilder != null || old.titleBuilder != null) _built.clear();
    _read();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _built.clear();
  }

  @override
  void dispose() {
    for (final node in _focus.values) {
      node.dispose();
    }
    _scroll.dispose();
    super.dispose();
  }

  void _read() {
    _roots = buildTree<ITreeNode<K>, K>(
      widget.nodes,
      keyOf: (node) => node.key,
      childrenOf: (node) => node.children,
      isLeafOf: (node) => node.isLeaf ?? false,
      disabledOf: (node) => node.disabled,
    );
    _byKey.clear();
    void index(List<IspaTreeNode<K>> list) {
      for (final node in list) {
        _byKey[node.key] = node;
        index(node.children);
      }
    }

    index(_roots);
    _loaded.removeWhere((key) => _byKey[key]?.children.isNotEmpty ?? false);
    _built.removeWhere((key, _) => !_byKey.containsKey(key));
    if (!_seeded && _roots.isNotEmpty) {
      _seeded = true;
      if (widget.defaultExpandAll) _expanded = allExpandableKeys(_roots);
    }
  }

  static ITreeNode<K> _given<K>(IspaTreeNode<K> node) => node.data! as ITreeNode<K>;

  List<ITreeNode<K>> _nodesOf(List<K> keys) => [
    for (final key in keys)
      if (_byKey[key] case final node?) _given(node),
  ];

  bool _canExpand(IspaTreeNode<K> node) =>
      node.children.isNotEmpty || (!node.isLeaf && (widget.loadData != null || _given(node).isLeaf == false));

  void _setExpanded(IspaTreeNode<K> node, bool expanded) {
    final keys = [
      for (final key in _expandedKeys)
        if (key != node.key) key,
      if (expanded) node.key,
    ];
    setState(() => _expanded = keys);
    widget.onExpand?.call(keys, (expanded: expanded, node: _given(node)));
  }

  Future<void> _toggle(IspaTreeNode<K> node) async {
    if (!_canExpand(node) || _loading.contains(node.key)) return;
    final open = !_expandedKeys.contains(node.key);
    _setExpanded(node, open);
    final load = widget.loadData;
    if (!open || load == null || node.isLeaf || node.children.isNotEmpty || _loaded.contains(node.key)) return;
    setState(() => _loading.add(node.key));
    try {
      await load(_given(node));
      // The children come with the next build.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && (_byKey[node.key]?.children.isEmpty ?? false)) _loaded.add(node.key);
      });
      WidgetsBinding.instance.scheduleFrame();
    } catch (_) {
      // A node that could not load closes again, so another press tries again.
      if (mounted) _setExpanded(node, false);
    } finally {
      if (mounted) setState(() => _loading.remove(node.key));
    }
  }

  void _select(IspaTreeNode<K> node) {
    if (node.disabled) return;
    final selected = !_selectedKeys.contains(node.key);
    final keys = selected ? [node.key] : <K>[];
    setState(() => _selected = keys);
    widget.onSelect?.call(keys, (selected: selected, node: _given(node), selectedNodes: _nodesOf(keys)));
  }

  void _check(IspaTreeNode<K> node) {
    if (node.disabled) return;
    final keys = toggleCheck(_roots, _checkedKeys, node);
    setState(() => _checked = keys);
    widget.onCheck?.call(keys, (checked: keys.contains(node.key), node: _given(node), checkedNodes: _nodesOf(keys)));
  }

  bool get _rowChecks => widget.checkable && widget.onSelect == null;

  FocusNode _focusOf(K key) => _focus[key] ??= _RowFocus(() => key == _stop, (node, event) => _onKey(key, node, event));

  // A node keeps the context of a row that is gone.
  bool _isBuilt(K key) => _focus[key]?.context?.mounted ?? false;

  /// The one tab stop: the row that had the focus, else the selected one, else the first. A row that is scrolled away cannot be it.
  K? get _stop {
    final there = [
      for (final row in _rows)
        if (_isBuilt(row.node.key)) row.node.key,
    ];
    return there.contains(_focusKey) ? _focusKey : (_selectedKeys.where(there.contains).firstOrNull ?? there.firstOrNull);
  }

  KeyEventResult _onKey(K key, FocusNode focus, KeyEvent event) {
    // Keys typed in a field or a button inside a title are that control's.
    final node = _byKey[key];
    if (node == null || !focus.hasPrimaryFocus || event is KeyUpEvent) return KeyEventResult.ignored;
    final pressed = event.logicalKey;
    if (pressed == LogicalKeyboardKey.enter || pressed == LogicalKeyboardKey.numpadEnter || pressed == LogicalKeyboardKey.space) {
      if (event is KeyDownEvent) pressed == LogicalKeyboardKey.space && widget.checkable ? _check(node) : _select(node);
      return KeyEventResult.handled;
    }
    final at = _rows.indexWhere((row) => row.node.key == key);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final open = _canExpand(node) && _expandedKeys.contains(key);
    void move(int to, {bool down = true}) {
      if (to < 0 || to >= _rows.length) return;
      final target = _rows[to].node.key;
      // A row that is not there yet takes the focus when it comes.
      final next = _focusOf(target)..requestFocus();
      setState(() => _focusKey = target);
      void show() {
        if (_isBuilt(target)) {
          Scrollable.ensureVisible(
            next.context!,
            alignmentPolicy: down ? ScrollPositionAlignmentPolicy.keepVisibleAtEnd : ScrollPositionAlignmentPolicy.keepVisibleAtStart,
          );
        }
      }

      if (_isBuilt(target) || !_scroll.hasClients) return show();
      // ponytail: near it by the average height of a row, which misses only where many titles far away take several lines.
      final position = _scroll.position;
      final height = (position.maxScrollExtent + position.viewportDimension) / _rows.length;
      _scroll.jumpTo(
        to == _rows.length - 1 ? position.maxScrollExtent : (height * to).clamp(position.minScrollExtent, position.maxScrollExtent),
      );
      WidgetsBinding.instance.addPostFrameCallback((_) => show());
    }

    if (pressed == LogicalKeyboardKey.arrowDown) {
      move(at + 1);
    } else if (pressed == LogicalKeyboardKey.arrowUp) {
      move(at - 1, down: false);
    } else if (pressed == LogicalKeyboardKey.home) {
      move(0, down: false);
    } else if (pressed == LogicalKeyboardKey.end) {
      move(_rows.length - 1);
    } else if (pressed == (rtl ? LogicalKeyboardKey.arrowLeft : LogicalKeyboardKey.arrowRight)) {
      if (!open) {
        _toggle(node);
      } else if (node.children.isNotEmpty) {
        move(at + 1);
      }
    } else if (pressed == (rtl ? LogicalKeyboardKey.arrowRight : LogicalKeyboardKey.arrowLeft)) {
      if (open) {
        _toggle(node);
      } else if (node.parent case final parent?) {
        move(_rows.indexWhere((row) => row.node.key == parent.key), down: false);
      }
    } else {
      return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final expanded = _expandedKeys.toSet();
    final selected = _selectedKeys.toSet();
    final checks = checkInfo(_roots, _checkedKeys);
    _rows = flattenTree(_roots, expanded);
    Widget rowAt(IspaTreeNode<K> node) {
      final key = node.key;
      final parent = _canExpand(node);
      final open = expanded.contains(key);
      final marked = selected.contains(key);
      final checked = checks.checked.contains(key);
      final half = checks.half.contains(key);
      final loading = _loading.contains(key);
      final shows = (
        (_given(node).title, node.disabled, node.level, parent, open, marked, checked, half, loading),
        (widget.blockNode, widget.showLine, widget.checkable, _rowChecks),
      );
      if (_built[key] case (final before, final row) when before == shows) return row;
      final row = KeyedSubtree(
        key: ValueKey(key),
        child: _row(node, parent: parent, open: open, selected: marked, checked: checked, half: half, loading: loading),
      );
      _built[key] = (shows, row);
      return row;
    }

    if (widget.scrolls) {
      return ListView.builder(
        controller: _scroll,
        padding: EdgeInsets.zero,
        itemCount: _rows.length,
        itemBuilder: (_, i) => rowAt(_rows[i].node),
        findChildIndexCallback: (key) {
          final at = _rows.indexWhere((row) => ValueKey(row.node.key) == key);
          return at < 0 ? null : at;
        },
      );
    }
    final column = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [for (final row in _rows) rowAt(row.node)],
    );
    final duration = IspaTheme.durationOf(context, (m) => m.fast);
    // AnimatedSize cannot take no time at all.
    if (duration == Duration.zero) return column;
    return AnimatedSize(duration: duration, curve: theme.motion.standardCurve, alignment: Alignment.topCenter, child: column);
  }

  /// One row. It is kept while it shows the same, so a press looks up the [node] of the moment.
  Widget _row(
    IspaTreeNode<K> node, {
    required bool parent,
    required bool open,
    required bool selected,
    required bool checked,
    required bool half,
    required bool loading,
  }) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final given = _given(node);
    IspaTreeNode<K> now() => _byKey[node.key] ?? node;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final ink = node.disabled ? colors.inkFaint : (selected ? colors.primaryInk : colors.ink);
    final depth = math.min(node.level, _maxIndent);
    Widget mark() => IspaCheckMark(checked: half ? null : checked, enabled: !node.disabled);

    final switcher = !parent
        ? const SizedBox(width: 48)
        : Semantics(
            container: true,
            button: true,
            label: loading
                ? texts('ispa.tree.loading', 'Loading')
                : (open ? texts('ispa.table.collapse', 'Collapse row') : texts('ispa.table.expand', 'Expand row')),
            child: IspaPressable(
              canRequestFocus: false,
              onPressed: () => _toggle(now()),
              builder: (context, state) => Container(
                width: 48,
                height: 48,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: colors.ink.withValues(alpha: state.active ? 0.08 : 0),
                  shape: BoxShape.circle,
                ),
                child: loading
                    ? IspaRing(size: 16, color: colors.primaryInk)
                    : AnimatedRotation(
                        turns: open ? (rtl ? -0.25 : 0.25) : 0,
                        duration: IspaTheme.durationOf(context, (m) => m.fast),
                        curve: theme.motion.standardCurve,
                        child: IIcon(rtl ? IspaIcons.chevronLeft : IspaIcons.chevronRight, size: 18, color: colors.inkMuted),
                      ),
              ),
            ),
          );

    final Widget title = widget.titleBuilder == null ? ExcludeSemantics(child: Text(given.title)) : widget.titleBuilder!(context, given);

    final body = Semantics(
      container: true,
      button: _rowChecks ? null : true,
      enabled: !node.disabled,
      selected: _rowChecks ? null : selected,
      checked: _rowChecks ? checked : null,
      mixed: _rowChecks ? half : null,
      expanded: parent ? open : null,
      label: widget.titleBuilder == null ? given.title : null,
      child: IspaPressable(
        focusNode: _focusOf(node.key),
        enabled: !node.disabled,
        onPressed: () {
          setState(() => _focusKey = node.key);
          _rowChecks ? _check(now()) : _select(now());
        },
        builder: (context, state) {
          // A selected block row is coloured as a whole, around the arrow too.
          final fill = selected && !widget.blockNode
              ? colors.primarySoft
              : (state.active ? colors.ink.withValues(alpha: 0.06) : const Color(0x00000000));
          final content = DefaultTextStyle.merge(
            style: theme.text(16, height: 1.4, color: ink),
            child: Row(
              mainAxisSize: widget.blockNode ? MainAxisSize.max : MainAxisSize.min,
              children: [
                if (_rowChecks) Padding(padding: const EdgeInsetsDirectional.only(end: 10), child: mark()),
                Flexible(child: title),
              ],
            ),
          );
          final box = Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(color: fill, borderRadius: BorderRadius.circular(6)),
            child: content,
          );
          return IspaFocusRing(
            visible: state.focused,
            radius: 6,
            gap: -3,
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 48),
              child: Align(
                alignment: AlignmentDirectional.centerStart,
                heightFactor: 1,
                child: Padding(padding: const EdgeInsets.symmetric(vertical: 4), child: box),
              ),
            ),
          );
        },
      ),
    );

    Widget row = Row(
      children: [
        SizedBox(width: depth * _indent),
        switcher,
        if (widget.checkable && !_rowChecks)
          Semantics(
            container: true,
            enabled: !node.disabled,
            checked: checked,
            mixed: half,
            label: given.title,
            child: IspaPressable(
              canRequestFocus: false,
              enabled: !node.disabled,
              onPressed: () => _check(now()),
              builder: (context, state) => SizedBox(width: 48, height: 48, child: Center(child: mark())),
            ),
          ),
        Expanded(child: body),
      ],
    );
    if (widget.blockNode && selected) {
      row = DecoratedBox(
        decoration: BoxDecoration(color: colors.primarySoft, borderRadius: BorderRadius.circular(6)),
        child: row,
      );
    }
    if (!widget.showLine || depth == 0) return row;
    return CustomPaint(painter: _Lines(depth, colors.border, rtl), child: row);
  }
}

/// The focus of a row, which Tab reaches only at the one stop of the tree.
class _RowFocus extends FocusNode {
  _RowFocus(this._isStop, FocusOnKeyEventCallback onKeyEvent) : super(debugLabel: 'ITree', onKeyEvent: onKeyEvent);

  final bool Function() _isStop;

  @override
  bool get skipTraversal => super.skipTraversal || !_isStop();

  // The widget of the focus writes back what it read when the row was made.
  @override
  set skipTraversal(bool value) {}
}

/// A line down every level above a row, under the arrow of that level.
class _Lines extends CustomPainter {
  const _Lines(this.levels, this.color, this.rtl);

  final int levels;
  final Color color;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = color;
    for (var level = 0; level < levels; level++) {
      final x = level * _indent + 24;
      canvas.drawRect(Rect.fromLTWH(rtl ? size.width - x - 1 : x, 0, 1, size.height), paint);
    }
  }

  @override
  bool shouldRepaint(_Lines old) => old.levels != levels || old.color != color || old.rtl != rtl;
}
