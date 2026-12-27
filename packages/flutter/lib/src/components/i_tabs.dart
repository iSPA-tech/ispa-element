import 'dart:ui' show SemanticsRole;

import 'package:flutter/widgets.dart';

import '../foundation/edge_fade.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_radio.dart';

/// One tab and its panel.
@immutable
class ITabItem<T> {
  const ITabItem({required this.value, required this.label, this.icon, this.disabled = false, this.builder});

  final T value;
  final String label;

  /// Before the label.
  final Widget? icon;
  final bool disabled;

  /// The panel. It is built the first time the tab is chosen and then kept. Null is a tab without a panel of its own.
  final WidgetBuilder? builder;
}

/// A line under the chosen tab, or boxes.
enum ITabsType { line, card }

/// Panels that share one place on the page, with a bar of tabs on top that scrolls sideways when it does not fit.
///
/// Contract: packages/contracts/components/tabs.md
class ITabs<T> extends StatefulWidget {
  const ITabs({
    super.key,
    required this.items,
    this.value,
    this.initialValue,
    this.onChanged,
    this.type = ITabsType.line,
    this.size = IspaSize.base,
    this.autoplay = false,
    this.interval = const Duration(seconds: 6),
    this.label,
  });

  final List<ITabItem<T>> items;

  /// The chosen tab, when the app keeps it. Null lets the tabs keep their own choice.
  final T? value;
  final T? initialValue;
  final ValueChanged<T>? onChanged;
  final ITabsType type;

  /// `xs` and `sm` are the small bar of the contract, `md` and `lg` the large one.
  final IspaSize size;

  /// Chooses the next tab every [interval], with a pause button. It stops for good at a press on the bar, and never runs with reduced motion.
  final bool autoplay;
  final Duration interval;

  /// The name of the tab bar.
  final String? label;

  @override
  State<ITabs<T>> createState() => _ITabsState<T>();
}

class _ITabsState<T> extends State<ITabs<T>> with SingleTickerProviderStateMixin {
  late T? _own = widget.initialValue;
  late final _timer = AnimationController(vsync: this)..addStatusListener(_timed);
  late final _lifecycle = AppLifecycleListener(onStateChange: (_) => _sync());
  final _scroll = ScrollController();
  final _row = GlobalKey();
  final _keys = <GlobalKey>[];
  final _nodes = <FocusNode>[];
  final _built = <T>{};

  /// The place of the chosen tab in the row, measured after a frame. Only the line listens to it: the frame after a choice also builds what
  /// the choice shows, and must not build the bar a second time.
  final _ink = ValueNotifier<({double left, double width})?>(null);
  int? _shown;
  bool _stopped = false;
  bool _touched = false;
  bool _inPanel = false;

  int get _active {
    final wanted = widget.value ?? _own;
    final at = widget.items.indexWhere((item) => item.value == wanted);
    return at >= 0 ? at : widget.items.indexWhere((item) => !item.disabled);
  }

  @override
  void initState() {
    super.initState();
    _lifecycle;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _sync();
  }

  @override
  void didUpdateWidget(ITabs<T> old) {
    super.didUpdateWidget(old);
    _sync();
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    _timer.dispose();
    _ink.dispose();
    _scroll.dispose();
    for (final node in _nodes) {
      node.dispose();
    }
    super.dispose();
  }

  bool get _plays => widget.autoplay && !IspaTheme.reducedMotionOf(context);

  /// Runs or stops the timer. A timer that starts again counts from a full interval.
  void _sync() {
    final state = WidgetsBinding.instance.lifecycleState;
    final run = _plays && !_stopped && !_touched && !_inPanel && (state == null || state == AppLifecycleState.resumed);
    if (!run) {
      _timer.reset();
    } else if (!_timer.isAnimating || _timer.duration != widget.interval) {
      _timer
        ..duration = widget.interval
        ..forward(from: 0);
    }
  }

  void _timed(AnimationStatus status) {
    if (status != AnimationStatus.completed || !mounted) return;
    final count = widget.items.length;
    for (var i = 1; i < count; i++) {
      final next = (_active + i) % count;
      if (widget.items[next].disabled) continue;
      _choose(next);
      break;
    }
    _timer.reset();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _sync();
    });
  }

  void _choose(int index) {
    final item = widget.items[index];
    if (item.disabled || index == _active) return;
    setState(() => _own = item.value);
    widget.onChanged?.call(item.value);
  }

  /// The person takes over.
  void _stop() {
    if (!widget.autoplay || _stopped) return;
    setState(() => _stopped = true);
    _sync();
  }

  void _measure() {
    if (!mounted) return;
    final active = _active;
    final row = _row.currentContext?.findRenderObject() as RenderBox?;
    final tab = active < 0 ? null : _keys[active].currentContext?.findRenderObject() as RenderBox?;
    if (row == null || tab == null) return;
    _ink.value = (left: tab.localToGlobal(Offset.zero, ancestor: row).dx, width: tab.size.width);
    if (_shown == active) return;
    // Only the bar scrolls, never the page around it. The first time it jumps.
    final duration = _shown == null ? Duration.zero : IspaTheme.durationOf(context, (m) => m.base);
    _shown = active;
    if (_scroll.hasClients) _scroll.position.ensureVisible(tab, alignment: 0.5, duration: duration);
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    // The bar is measured again when the text grows.
    MediaQuery.textScalerOf(context);
    final items = widget.items;
    final active = _active;
    while (_nodes.length < items.length) {
      _nodes.add(FocusNode(debugLabel: 'ITabs'));
      _keys.add(GlobalKey());
    }
    final enabled = [for (final item in items) !item.disabled];
    for (var i = 0; i < items.length; i++) {
      _nodes[i].skipTraversal = i != active;
    }
    if (active >= 0) _built.add(items[active].value);
    WidgetsBinding.instance.addPostFrameCallback((_) => _measure());

    final card = widget.type == ITabsType.card;
    final (fontSize, padding) = switch (widget.size) {
      IspaSize.xs || IspaSize.sm => (14.0, 8.0),
      IspaSize.base => (15.0, 12.0),
      IspaSize.md || IspaSize.lg => (17.0, 16.0),
    };
    final direction = Directionality.of(context);
    final duration = IspaTheme.durationOf(context, (m) => m.base);

    Widget tab(int i) {
      final item = items[i];
      final selected = i == active;
      final ink = item.disabled ? colors.inkFaint : (selected ? colors.primaryInk : colors.ink);
      final side = BorderSide(color: colors.border);
      return Focus(
        key: _keys[i],
        canRequestFocus: false,
        skipTraversal: true,
        includeSemantics: false,
        onKeyEvent: (_, event) {
          final to = ispaRovingTarget(event, direction, i, enabled);
          if (to == null) return KeyEventResult.ignored;
          // Arrow keys move the focus only: Enter or Space chooses.
          _stop();
          _nodes[to].requestFocus();
          return KeyEventResult.handled;
        },
        child: Semantics(
          container: true,
          role: SemanticsRole.tab,
          selected: selected,
          enabled: !item.disabled,
          child: IspaPressable(
            onPressed: item.disabled
                ? null
                : () {
                    _stop();
                    _choose(i);
                  },
            enabled: !item.disabled,
            focusNode: _nodes[i],
            builder: (context, state) => IspaFocusRing(
              visible: state.focused,
              radius: theme.radius,
              gap: -4,
              child: Container(
                constraints: BoxConstraints(minHeight: theme.tapTarget, minWidth: theme.tapTarget),
                padding: EdgeInsets.symmetric(horizontal: card ? 16 : 12, vertical: padding),
                decoration: !card
                    ? BoxDecoration(color: state.active ? colors.ink.withValues(alpha: 0.06) : null)
                    : BoxDecoration(
                        color: selected ? colors.surface : colors.surfaceSunken,
                        borderRadius: const BorderRadius.vertical(top: Radius.circular(8)),
                        // The chosen box is open at the bottom: it covers the line of the bar.
                        border: Border(top: side, left: side, right: side, bottom: selected ? BorderSide.none : side),
                      ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  mainAxisAlignment: MainAxisAlignment.center,
                  spacing: 8,
                  children: [
                    if (item.icon case final icon?)
                      IconTheme(
                        data: IconThemeData(size: 18, color: ink),
                        child: icon,
                      ),
                    Text(
                      item.label,
                      style: theme.text(fontSize, weight: FontWeight.w500, color: ink, height: 1.4),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    }

    Widget atInk(Widget Function(({double left, double width}) ink) build) =>
        ValueListenableBuilder(valueListenable: _ink, builder: (context, ink, _) => ink == null ? const SizedBox.shrink() : build(ink));

    final bar = SingleChildScrollView(
      controller: _scroll,
      scrollDirection: Axis.horizontal,
      child: Stack(
        children: [
          Semantics(
            container: true,
            explicitChildNodes: true,
            role: SemanticsRole.tabBar,
            label: widget.label,
            child: Row(
              key: _row,
              mainAxisSize: MainAxisSize.min,
              spacing: card ? 2 : 8,
              children: [for (var i = 0; i < items.length; i++) tab(i)],
            ),
          ),
          if (!card)
            atInk(
              (ink) => AnimatedPositioned(
                duration: duration,
                curve: theme.motion.selectionCurve,
                left: ink.left,
                width: ink.width,
                bottom: 0,
                height: 2,
                child: ColoredBox(color: colors.primary),
              ),
            ),
          if (_plays && !_stopped)
            atInk(
              (ink) => Positioned(
                left: ink.left,
                width: ink.width,
                bottom: card ? 1 : 0,
                height: 3,
                child: IgnorePointer(
                  // It fills all the time, so it paints by itself.
                  child: RepaintBoundary(
                    child: AnimatedBuilder(
                      animation: _timer,
                      builder: (context, _) => FractionallySizedBox(
                        alignment: AlignmentDirectional.centerStart,
                        widthFactor: _timer.value,
                        child: ColoredBox(color: colors.focus),
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
    final pauseText = _stopped ? texts('ispa.tabs.play', 'Play') : texts('ispa.tabs.pause', 'Pause');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Stack(
          children: [
            PositionedDirectional(start: 0, end: 0, bottom: 0, height: 1, child: ColoredBox(color: colors.border)),
            Row(
              children: [
                Expanded(
                  child: Align(
                    alignment: AlignmentDirectional.centerStart,
                    child: IspaEdgeFade(child: bar),
                  ),
                ),
                if (_plays)
                  IspaIconButton(
                    icon: IIcon(_stopped ? const IspaIconData('M7 5l8 5-8 5z') : const IspaIconData('M7.5 5v10M12.5 5v10', stroke: 2)),
                    label: pauseText,
                    onPressed: () {
                      setState(() => _stopped = !_stopped);
                      _sync();
                    },
                  ),
              ],
            ),
          ],
        ),
        if (items.any((item) => item.builder != null))
          Padding(
            padding: const EdgeInsets.only(top: 16),
            child: Focus(
              canRequestFocus: false,
              skipTraversal: true,
              includeSemantics: false,
              onFocusChange: (focused) {
                _inPanel = focused;
                _sync();
              },
              child: Listener(
                onPointerDown: (_) {
                  _touched = true;
                  _sync();
                },
                onPointerUp: (_) {
                  _touched = false;
                  _sync();
                },
                onPointerCancel: (_) {
                  _touched = false;
                  _sync();
                },
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    for (var i = 0; i < items.length; i++)
                      if (_built.contains(items[i].value) && items[i].builder != null)
                        Offstage(
                          key: ValueKey(items[i].value),
                          offstage: i != active,
                          child: TickerMode(
                            enabled: i == active,
                            child: ExcludeFocus(
                              excluding: i != active,
                              child: Builder(builder: items[i].builder!),
                            ),
                          ),
                        ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}
