import 'package:flutter/widgets.dart';

import '../foundation/edge_fade.dart';
import '../foundation/field.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_radio.dart';

/// One choice of an [ISegmented].
@immutable
class ISegmentedOption<T> {
  const ISegmentedOption({required this.value, required this.label, this.icon, this.disabled = false});

  final T value;
  final String label;

  /// Before the label. It is decoration: the label has to say the same.
  final Widget? icon;
  final bool disabled;
}

/// A choice between a few options that are all visible, with a thumb that slides to the chosen one. The options are as wide as the widest;
/// when they do not fit, the control scrolls sideways.
///
/// With [block] it lays itself out by the width it gets, so it cannot stand inside an `IntrinsicWidth` or `IntrinsicHeight` then.
///
/// Contract: packages/contracts/components/segmented.md
class ISegmented<T> extends StatefulWidget {
  const ISegmented({
    super.key,
    required this.options,
    required this.value,
    required this.onChanged,
    this.size = IspaSize.base,
    this.block = false,
    this.label,
  });

  final List<ISegmentedOption<T>> options;

  /// A value that matches no option shows no thumb.
  final T? value;

  /// Null disables every option.
  final ValueChanged<T>? onChanged;

  /// `xs` and `sm` are the small control of the contract, the others the medium one.
  final IspaSize size;

  /// Fills the width of its parent, every option the same share.
  final bool block;

  /// The name of the group.
  final String? label;

  @override
  State<ISegmented<T>> createState() => _ISegmentedState<T>();
}

class _ISegmentedState<T> extends State<ISegmented<T>> {
  final _scroll = ScrollController();
  final _nodes = <FocusNode>[];
  final _keys = <GlobalKey>[];

  @override
  void didUpdateWidget(ISegmented<T> old) {
    super.didUpdateWidget(old);
    if (old.value == widget.value) return;
    final duration = IspaTheme.durationOf(context, (m) => m.base);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final at = widget.options.indexWhere((o) => o.value == widget.value);
      final box = at < 0 || !mounted ? null : _keys[at].currentContext?.findRenderObject();
      // Only this row scrolls, never the page around it.
      if (box != null && _scroll.hasClients) _scroll.position.ensureVisible(box, alignment: 0.5, duration: duration);
    });
  }

  @override
  void dispose() {
    _scroll.dispose();
    for (final node in _nodes) {
      node.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final field = IspaField.of(context, label: widget.label);
    final options = widget.options;
    final count = options.length;
    while (_nodes.length < count) {
      _nodes.add(FocusNode(debugLabel: 'ISegmented'));
      _keys.add(GlobalKey());
    }
    final enabled = [for (final option in options) widget.onChanged != null && !option.disabled];
    final chosen = options.indexWhere((o) => o.value == widget.value);
    final stop = chosen >= 0 && enabled[chosen] ? chosen : enabled.indexOf(true);
    for (var i = 0; i < count; i++) {
      _nodes[i].skipTraversal = i != stop;
    }
    final small = widget.size == IspaSize.xs || widget.size == IspaSize.sm;
    final margin = small ? 6.0 : 0.0;
    final direction = Directionality.of(context);

    Widget option(int i) => Focus(
      key: _keys[i],
      canRequestFocus: false,
      skipTraversal: true,
      includeSemantics: false,
      onKeyEvent: (_, event) {
        final to = ispaRovingTarget(event, direction, i, enabled);
        if (to == null) return KeyEventResult.ignored;
        _nodes[to].requestFocus();
        if (to != chosen) widget.onChanged?.call(options[to].value);
        return KeyEventResult.handled;
      },
      child: Semantics(
        container: true,
        inMutuallyExclusiveGroup: true,
        checked: i == chosen,
        selected: ispaChosen(i == chosen),
        enabled: enabled[i],
        child: IspaPressable(
          onPressed: !enabled[i] ? null : (i == chosen ? () {} : () => widget.onChanged!(options[i].value)),
          enabled: enabled[i],
          focusNode: _nodes[i],
          builder: (context, state) => IspaFocusRing(
            visible: state.focused,
            radius: theme.radius,
            gap: -4,
            child: Container(
              constraints: BoxConstraints(minHeight: theme.tapTarget, minWidth: theme.tapTarget),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              alignment: Alignment.center,
              child: _content(
                options[i],
                theme.text(
                  small ? 13 : 15,
                  weight: FontWeight.w500,
                  color: !enabled[i] ? colors.inkFaint : (i == chosen ? colors.ink : colors.inkMuted),
                ),
              ),
            ),
          ),
        ),
      ),
    );

    Widget row(double minWidth) => IspaEdgeFade(
      child: SingleChildScrollView(
        controller: _scroll,
        scrollDirection: Axis.horizontal,
        child: ConstrainedBox(
          constraints: BoxConstraints(minWidth: minWidth),
          child: IntrinsicWidth(
            child: Stack(
              children: [
                Positioned.fill(
                  top: margin,
                  bottom: margin,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: colors.surfaceSunken,
                      borderRadius: BorderRadius.circular(theme.radius + 2),
                      border: Border.all(color: colors.border),
                    ),
                  ),
                ),
                if (chosen >= 0)
                  Positioned.fill(
                    left: 4,
                    right: 4,
                    top: margin + 3,
                    bottom: margin + 3,
                    child: AnimatedAlign(
                      duration: IspaTheme.durationOf(context, (m) => m.base),
                      curve: theme.motion.selectionCurve,
                      alignment: AlignmentDirectional(count == 1 ? 0 : -1 + 2 * chosen / (count - 1), 0),
                      child: FractionallySizedBox(
                        widthFactor: 1 / count,
                        heightFactor: 1,
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            color: theme.raised,
                            borderRadius: BorderRadius.circular(theme.radius - 1),
                            boxShadow: const [BoxShadow(color: Color(0x1F000000), blurRadius: 3, offset: Offset(0, 1))],
                          ),
                        ),
                      ),
                    ),
                  ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4),
                  child: Row(children: [for (var i = 0; i < count; i++) Expanded(child: option(i))]),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: field.label,
      hint: field.message,
      child: widget.block
          ? LayoutBuilder(builder: (context, constraints) => row(constraints.hasBoundedWidth ? constraints.maxWidth : 0))
          : row(0),
    );
  }

  static Widget _content(ISegmentedOption<Object?> option, TextStyle style) {
    final label = Text(option.label, maxLines: 1, softWrap: false, style: style);
    final icon = option.icon;
    if (icon == null) return label;
    return Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 6,
      children: [
        ExcludeSemantics(
          child: IconTheme.merge(
            data: IconThemeData(size: 18, color: style.color),
            child: icon,
          ),
        ),
        label,
      ],
    );
  }
}
