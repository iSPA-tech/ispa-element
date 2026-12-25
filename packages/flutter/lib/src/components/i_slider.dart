import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/numbers.dart';
import '../foundation/field.dart';
import '../foundation/pressable.dart';
import '../theme/theme.dart';

/// A handle on a rail that chooses a number between [min] and [max], by tap, sideways drag or arrow keys.
///
/// Contract: packages/contracts/components/slider.md
class ISlider extends StatefulWidget {
  const ISlider({
    super.key,
    required this.value,
    required this.onChanged,
    this.onChangeEnd,
    this.min = 0,
    this.max = 100,
    this.step = 1,
    this.label,
    this.format,
    this.focusNode,
  });

  /// A value outside [min] and [max] is shown at the nearest end.
  final double value;

  /// Null disables the slider.
  final ValueChanged<double>? onChanged;

  /// Once, when the finger lifts, and on every key press.
  final ValueChanged<double>? onChangeEnd;
  final double min;
  final double max;
  final double step;
  final String? label;

  /// How the value is written in the bubble and read by a screen reader, such as `(v) => '${v.round()} km'`. Null writes the number.
  final String Function(double value)? format;
  final FocusNode? focusNode;

  @override
  State<ISlider> createState() => _ISliderState();
}

class _ISliderState extends State<ISlider> {
  static const _handle = 24.0;
  bool _dragging = false;
  bool _focused = false;

  /// What was last given to the app during this drag, for [ISlider.onChangeEnd].
  double? _last;

  double get _shown => widget.value.clamp(widget.min, widget.max).toDouble();

  bool _give(double value) {
    if (widget.onChanged == null || value == (_last ?? widget.value)) return false;
    _last = value;
    widget.onChanged!(value);
    return true;
  }

  void _at(double dx) {
    // The render object of the state is the slider itself, as wide as its rail with half a handle on both sides.
    final width = context.size!.width;
    var ratio = (dx - _handle / 2) / (width - _handle);
    if (Directionality.of(context) == TextDirection.rtl) ratio = 1 - ratio;
    _give(valueAtRatio(ratio, widget.min, widget.max, widget.step).toDouble());
  }

  void _end() {
    widget.onChangeEnd?.call(_last ?? _shown);
    _last = null;
    if (mounted) setState(() => _dragging = false);
  }

  double _stepped(String key) => (sliderKey(key, _shown, widget.min, widget.max, widget.step) ?? _shown).toDouble();

  void _key(String key) {
    final next = _stepped(key);
    _last = null;
    _give(next);
    _last = null;
    widget.onChangeEnd?.call(next);
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final field = IspaField.of(context, label: widget.label);
    final enabled = widget.onChanged != null;
    final locale = IspaTheme.localeOf(context);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    String text(double value) => widget.format?.call(value) ?? formatNumber(value, locale: locale);
    final ratio = ratioOf(_shown, widget.min, widget.max).toDouble();
    final fill = enabled ? colors.primary : colors.borderStrong;

    return Semantics(
      container: true,
      slider: true,
      enabled: enabled,
      label: field.label,
      hint: field.message,
      value: text(_shown),
      increasedValue: text(_stepped('ArrowRight')),
      decreasedValue: text(_stepped('ArrowLeft')),
      onIncrease: enabled ? () => _key('ArrowRight') : null,
      onDecrease: enabled ? () => _key('ArrowLeft') : null,
      validationResult: field.validation,
      child: Focus(
        canRequestFocus: false,
        skipTraversal: true,
        includeSemantics: false,
        onKeyEvent: (_, event) {
          if (!enabled || event is KeyUpEvent) return KeyEventResult.ignored;
          var key = event.logicalKey.keyLabel.replaceAll(' ', '');
          if (rtl && key == 'ArrowLeft') {
            key = 'ArrowRight';
          } else if (rtl && key == 'ArrowRight') {
            key = 'ArrowLeft';
          }
          if (sliderKey(key, _shown, widget.min, widget.max, widget.step) == null) return KeyEventResult.ignored;
          _key(key);
          return KeyEventResult.handled;
        },
        child: FocusableActionDetector(
          enabled: enabled,
          focusNode: widget.focusNode,
          includeFocusSemantics: false,
          onShowFocusHighlight: (on) => setState(() => _focused = on),
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            excludeFromSemantics: true,
            onTapUp: !enabled
                ? null
                : (details) {
                    _at(details.localPosition.dx);
                    _end();
                  },
            onHorizontalDragStart: !enabled
                ? null
                : (details) {
                    setState(() => _dragging = true);
                    _at(details.localPosition.dx);
                  },
            onHorizontalDragUpdate: !enabled ? null : (details) => _at(details.localPosition.dx),
            onHorizontalDragEnd: !enabled ? null : (_) => _end(),
            onHorizontalDragCancel: !enabled ? null : () => setState(() => _dragging = false),
            child: LimitedBox(
              maxWidth: 240,
              child: SizedBox(
                width: double.infinity,
                height: theme.tapTarget,
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    PositionedDirectional(
                      start: _handle / 2,
                      end: _handle / 2,
                      top: theme.tapTarget / 2 - 3,
                      height: 6,
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          _bar(colors.border),
                          FractionallySizedBox(alignment: AlignmentDirectional.centerStart, widthFactor: ratio, child: _bar(fill)),
                        ],
                      ),
                    ),
                    Align(
                      alignment: AlignmentDirectional(ratio * 2 - 1, 0),
                      child: SizedBox.square(
                        dimension: _handle,
                        child: Stack(
                          clipBehavior: Clip.none,
                          fit: StackFit.expand,
                          children: [
                            IspaFocusRing(
                              visible: _focused,
                              radius: _handle / 2,
                              child: DecoratedBox(
                                decoration: BoxDecoration(
                                  color: colors.surface,
                                  shape: BoxShape.circle,
                                  border: Border.all(color: fill, width: 3),
                                ),
                              ),
                            ),
                            // The bubble with the value, over the handle while it is dragged or has the focus of a keyboard.
                            if (enabled && (_dragging || _focused))
                              Positioned(
                                left: _handle / 2 - 60,
                                width: 120,
                                bottom: theme.tapTarget / 2 + 8,
                                child: IgnorePointer(
                                  child: ExcludeSemantics(
                                    child: Center(
                                      child: DecoratedBox(
                                        decoration: BoxDecoration(color: colors.ink, borderRadius: BorderRadius.circular(6)),
                                        child: Padding(
                                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                          child: Text(text(_shown), style: theme.text(13, color: colors.surface, tabular: true)),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _bar(Color color) => DecoratedBox(
    decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3)),
  );
}
