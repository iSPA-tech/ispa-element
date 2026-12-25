import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/numbers.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// A row of stars that shows a score, or lets a person give one, in whole or half steps, by tap, sideways drag or arrow keys.
///
/// Contract: packages/contracts/components/rate.md
class IRate extends StatefulWidget {
  const IRate({
    super.key,
    required this.value,
    this.onChanged,
    this.count = 5,
    this.allowHalf = false,
    this.allowClear = true,
    this.size = IspaSize.base,
    this.label,
    this.focusNode,
  });

  final double value;

  /// Null shows the score only.
  final ValueChanged<double>? onChanged;
  final int count;
  final bool allowHalf;

  /// Choosing the score that is already set clears it.
  final bool allowClear;

  /// The size of the stars.
  final IspaSize size;
  final String? label;
  final FocusNode? focusNode;

  @override
  State<IRate> createState() => _IRateState();
}

class _IRateState extends State<IRate> {
  /// The score under the finger while it drags.
  double? _preview;
  bool _focused = false;

  double get _step => widget.allowHalf ? 0.5 : 1;

  double _at(double dx, double cell) {
    final width = cell * widget.count;
    final x = Directionality.of(context) == TextDirection.rtl ? width - dx : dx;
    return ((x / cell / _step).ceil() * _step).clamp(_step, widget.count.toDouble()).toDouble();
  }

  double _next(int direction) {
    final steps = widget.value / _step;
    return (((direction > 0 ? steps.floor() : steps.ceil()) + direction) * _step).clamp(0, widget.count).toDouble();
  }

  void _give(double value) {
    if (value != widget.value) widget.onChanged?.call(value);
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final field = IspaField.of(context, label: widget.label);
    final locale = IspaTheme.localeOf(context);
    final enabled = widget.onChanged != null;
    final star = switch (widget.size) {
      IspaSize.xs => 16.0,
      IspaSize.sm => 20.0,
      IspaSize.base => 28.0,
      IspaSize.md => 32.0,
      IspaSize.lg => 36.0,
    };
    String spoken(double value) =>
        texts('ispa.rate.value', '{value} of {count} stars', {'value': formatNumber(value, locale: locale), 'count': widget.count});

    Widget stars(double cell, double drawn) => Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 0; i < widget.count; i++)
          SizedBox(
            width: cell,
            height: math.max(cell, drawn),
            child: Center(
              child: SizedBox.square(
                dimension: drawn,
                child: Stack(
                  children: [
                    IIcon(IspaIcons.star, size: drawn, color: colors.borderStrong),
                    ClipRect(
                      child: Align(
                        alignment: AlignmentDirectional.centerStart,
                        widthFactor: ((_preview ?? widget.value) - i).clamp(0, 1).toDouble(),
                        child: IIcon(IspaIcons.star, size: drawn, color: colors.bandWait),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );

    if (!enabled) {
      return Semantics(
        container: true,
        image: true,
        label: [?field.label, spoken(widget.value)].join(', '),
        child: ExcludeSemantics(
          child: LayoutBuilder(
            builder: (context, constraints) {
              final cell = math.min(star + 6, constraints.maxWidth / widget.count);
              return stars(cell, math.min(star, cell));
            },
          ),
        ),
      );
    }
    return Semantics(
      container: true,
      slider: true,
      label: field.label,
      hint: field.message,
      value: spoken(widget.value),
      increasedValue: spoken(_next(1)),
      decreasedValue: spoken(_next(-1)),
      onIncrease: () => _give(_next(1)),
      onDecrease: () => _give(_next(-1)),
      validationResult: field.validation,
      child: Focus(
        canRequestFocus: false,
        skipTraversal: true,
        includeSemantics: false,
        onKeyEvent: (_, event) {
          if (event is KeyUpEvent) return KeyEventResult.ignored;
          final rtl = Directionality.of(context) == TextDirection.rtl;
          final key = event.logicalKey;
          if (key == LogicalKeyboardKey.arrowUp || key == (rtl ? LogicalKeyboardKey.arrowLeft : LogicalKeyboardKey.arrowRight)) {
            _give(_next(1));
          } else if (key == LogicalKeyboardKey.arrowDown || key == (rtl ? LogicalKeyboardKey.arrowRight : LogicalKeyboardKey.arrowLeft)) {
            _give(_next(-1));
          } else if (key == LogicalKeyboardKey.home) {
            _give(0);
          } else if (key == LogicalKeyboardKey.end) {
            _give(widget.count.toDouble());
          } else {
            return KeyEventResult.ignored;
          }
          return KeyEventResult.handled;
        },
        child: FocusableActionDetector(
          focusNode: widget.focusNode,
          includeFocusSemantics: false,
          onShowFocusHighlight: (on) => setState(() => _focused = on),
          child: LayoutBuilder(
            builder: (context, constraints) {
              final cell = math.min(theme.tapTarget, constraints.maxWidth / widget.count);
              return IspaFocusRing(
                visible: _focused,
                radius: theme.radius,
                gap: 0,
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  excludeFromSemantics: true,
                  onTapUp: (details) {
                    final score = _at(details.localPosition.dx, cell);
                    _give(widget.allowClear && score == widget.value ? 0 : score);
                  },
                  onHorizontalDragStart: (details) => setState(() => _preview = _at(details.localPosition.dx, cell)),
                  onHorizontalDragUpdate: (details) => setState(() => _preview = _at(details.localPosition.dx, cell)),
                  onHorizontalDragEnd: (_) {
                    final score = _preview;
                    setState(() => _preview = null);
                    if (score != null) _give(score);
                  },
                  onHorizontalDragCancel: () => setState(() => _preview = null),
                  child: ExcludeSemantics(child: stars(cell, math.min(star, cell))),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
