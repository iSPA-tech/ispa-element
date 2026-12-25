import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// One section of an [ICollapse].
@immutable
class ICollapsePanel<T> {
  const ICollapsePanel({required this.value, required this.header, required this.child, this.extra, this.forceRender = false});

  final T value;
  final String header;
  final Widget child;

  /// At the end of the header. A press on it opens or closes the panel too.
  final Widget? extra;

  /// Builds the content before the panel is first opened.
  final bool forceRender;
}

/// A stack of panels whose headers open and close their content.
///
/// Contract: packages/contracts/components/collapse.md
class ICollapse<T> extends StatefulWidget {
  const ICollapse({
    super.key,
    required this.panels,
    this.value,
    this.initialValue = const [],
    this.onChanged,
    this.accordion = false,
    this.bordered = true,
    this.ghost = false,
    this.size = IspaSize.base,
  });

  final List<ICollapsePanel<T>> panels;

  /// The open panels, when the app keeps them. Null lets the collapse keep its own, starting with [initialValue].
  final List<T>? value;
  final List<T> initialValue;
  final ValueChanged<List<T>>? onChanged;

  /// One panel is open at most.
  final bool accordion;
  final bool bordered;

  /// No box, no tint and no lines.
  final bool ghost;

  /// `xs` and `sm` are the small one of the contract, `md` and `lg` the large one.
  final IspaSize size;

  @override
  State<ICollapse<T>> createState() => _ICollapseState<T>();
}

class _ICollapseState<T> extends State<ICollapse<T>> {
  late List<T> _own = widget.initialValue;
  final _built = <T>{};

  void _toggle(T value) {
    final open = widget.value ?? _own;
    final next = open.contains(value) ? [...open.where((v) => v != value)] : (widget.accordion ? [value] : [...open, value]);
    setState(() => _own = next);
    widget.onChanged?.call(next);
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final framed = widget.bordered && !widget.ghost;
    final (across, down, pad) = switch (widget.size) {
      IspaSize.xs || IspaSize.sm => (12.0, 8.0, 12.0),
      IspaSize.base => (16.0, 12.0, 16.0),
      IspaSize.md || IspaSize.lg => (24.0, 16.0, 24.0),
    };
    final open = widget.value ?? _own;
    final duration = IspaTheme.durationOf(context, (m) => m.base);

    Widget panel(int i) {
      final item = widget.panels[i];
      final shown = open.contains(item.value);
      if (shown || item.forceRender) _built.add(item.value);
      final body = !_built.contains(item.value)
          ? const SizedBox(width: double.infinity)
          // A closed panel is neither read nor reached by the focus, and keeps its state.
          : Offstage(
              offstage: !shown,
              child: TickerMode(
                enabled: shown,
                child: ExcludeFocus(
                  excluding: !shown,
                  child: Container(
                    width: double.infinity,
                    decoration: BoxDecoration(
                      color: framed ? colors.surface : null,
                      border: framed ? Border(top: BorderSide(color: colors.border)) : null,
                    ),
                    padding: EdgeInsets.fromLTRB(pad, widget.ghost ? down : (framed ? pad : 4), pad, widget.ghost ? down : pad),
                    child: item.child,
                  ),
                ),
              ),
            );
      return DecoratedBox(
        key: ValueKey(item.value),
        decoration: BoxDecoration(
          border: widget.ghost || i == widget.panels.length - 1 ? null : Border(bottom: BorderSide(color: colors.border)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Semantics(
              container: true,
              button: true,
              expanded: shown,
              child: IspaPressable(
                onPressed: () => _toggle(item.value),
                builder: (context, state) => IspaFocusRing(
                  visible: state.focused,
                  radius: theme.radius,
                  gap: -4,
                  child: Container(
                    constraints: BoxConstraints(minHeight: theme.tapTarget),
                    color: state.active ? colors.ink.withValues(alpha: 0.06) : null,
                    padding: EdgeInsets.symmetric(horizontal: across, vertical: down),
                    child: Row(
                      spacing: 12,
                      children: [
                        AnimatedRotation(
                          turns: shown ? (rtl ? -0.25 : 0.25) : 0,
                          duration: IspaTheme.durationOf(context, (m) => m.fast),
                          curve: theme.motion.standardCurve,
                          child: IIcon(rtl ? IspaIcons.chevronLeft : IspaIcons.chevronRight, size: 16, color: colors.inkMuted),
                        ),
                        Expanded(
                          child: Text(item.header, style: theme.text(16, weight: FontWeight.w500, height: 1.4)),
                        ),
                        if (item.extra case final extra?)
                          ConstrainedBox(
                            constraints: BoxConstraints(maxWidth: math.max(96, MediaQuery.sizeOf(context).width * 0.3)),
                            child: DefaultTextStyle(
                              style: theme.text(14, color: colors.inkMuted),
                              child: extra,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            // With no movement there is nothing to animate.
            if (duration == Duration.zero)
              body
            else
              AnimatedSize(duration: duration, curve: theme.motion.standardCurve, alignment: Alignment.topCenter, child: body),
          ],
        ),
      );
    }

    final radius = BorderRadius.circular(theme.radius);
    return Container(
      clipBehavior: widget.ghost ? Clip.none : Clip.antiAlias,
      decoration: BoxDecoration(color: widget.ghost ? null : colors.surfaceSunken, borderRadius: radius),
      foregroundDecoration: framed
          ? BoxDecoration(
              borderRadius: radius,
              border: Border.all(color: colors.border),
            )
          : null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [for (var i = 0; i < widget.panels.length; i++) panel(i)]),
    );
  }
}
