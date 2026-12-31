import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/numbers.dart';
import '../foundation/editable.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// Number field with limits, a step, fixed decimals, and a formatter for units or grouping. A minus and a plus button stand at its ends;
/// holding one repeats the step.
///
/// Every typed text that is a number in range is reported at once. Leaving the field, or the key of the keyboard, clamps and rounds it.
///
/// Contract: packages/contracts/components/input-number.md
class IInputNumber extends StatefulWidget {
  const IInputNumber({
    super.key,
    required this.value,
    required this.onChanged,
    this.min = double.negativeInfinity,
    this.max = double.infinity,
    this.step = 1,
    this.precision,
    this.formatter,
    this.parser,
    this.size = IspaSize.base,
    this.status,
    this.label,
    this.placeholder,
    this.readOnly = false,
    this.controls = true,
    this.keyboard = true,
    this.addonBefore,
    this.addonAfter,
    this.width,
    this.focusNode,
    this.onSubmitted,
    this.onStep,
  });

  /// Null is an empty field.
  final num? value;

  /// Null disables the field.
  final ValueChanged<num?>? onChanged;
  final num min;
  final num max;
  final num step;

  /// Number of decimals kept and shown.
  final int? precision;

  /// The text shown while the field does not have the focus, from the plain number.
  final String Function(String value)? formatter;

  /// Turns the typed text back into a number or its text. Needed with a [formatter] when the formatted text is to be edited.
  final Object Function(String text)? parser;
  final IspaSize size;
  final IspaStatus? status;

  /// What a screen reader says, for a field without a form item around it.
  final String? label;
  final String? placeholder;
  final bool readOnly;

  /// The minus and plus buttons.
  final bool controls;

  /// The arrow keys of a hardware keyboard step the value.
  final bool keyboard;

  /// Attached outside the field.
  final Widget? addonBefore;
  final Widget? addonAfter;

  /// Of the whole control. Null is wide enough for the buttons and a short number; `double.infinity` fills the parent.
  final double? width;
  final FocusNode? focusNode;

  /// The key of the keyboard was pressed; the value is settled.
  final ValueChanged<num?>? onSubmitted;

  /// A step was made: the new value and how far it went.
  final void Function(num value, num offset)? onStep;

  @override
  State<IInputNumber> createState() => _IInputNumberState();
}

class _IInputNumberState extends State<IInputNumber> {
  FocusNode? _ownFocus;
  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'IInputNumber'));
  late final _text = TextEditingController(text: _display(toNumberValue(widget.value)));

  /// The last value this field saw or reported, to tell its own report from a change by the app.
  late num? _current = toNumberValue(widget.value);
  Timer? _repeat;
  bool _hovered = false;

  NumberLimits get _limits => NumberLimits(min: widget.min, max: widget.max, precision: widget.precision);
  bool get _editable => widget.onChanged != null && !widget.readOnly;

  // The decimal keypad of many languages, Vietnamese among them, has a comma and no dot.
  static final _comma = RegExp(r'^(\s*-?\d*),(\d*\s*)$');
  static Object _dot(String text) => text.replaceFirstMapped(_comma, (match) => '${match[1]}.${match[2]}');
  Object Function(String text) get _read => widget.parser ?? _dot;

  String _plain(num? n) => n == null ? '' : plainNumber(n, widget.precision);
  String _display(num? n) => n == null || widget.formatter == null ? _plain(n) : widget.formatter!(_plain(n));
  String _editing(num? n) => widget.formatter != null && widget.parser != null ? _display(n) : _plain(n);

  void _show(String text) {
    if (_text.text == text) return;
    _text.value = TextEditingValue(
      text: text,
      selection: TextSelection.collapsed(offset: text.length),
    );
  }

  @override
  void initState() {
    super.initState();
    _focus.addListener(_onFocus);
  }

  @override
  void didUpdateWidget(IInputNumber old) {
    super.didUpdateWidget(old);
    if (old.focusNode != widget.focusNode) {
      (old.focusNode ?? _ownFocus)?.removeListener(_onFocus);
      _focus.addListener(_onFocus);
    }
    if (!_editable) _stop();
    final value = toNumberValue(widget.value);
    final changed = old.value != widget.value && value != _current;
    if (changed) _current = value;
    if (!_focus.hasFocus) {
      _show(_display(value));
    } else if (changed && parseNumberText(_text.text, _read) != value) {
      _show(_editing(value));
    }
  }

  @override
  void dispose() {
    _stop();
    _focus.removeListener(_onFocus);
    _ownFocus?.dispose();
    _text.dispose();
    super.dispose();
  }

  // Also repaints the edge of the box.
  void _onFocus() {
    setState(() {});
    if (_focus.hasFocus) {
      // A formatted text is awkward to type into, so without a parser the plain number is edited.
      if (widget.formatter != null && widget.parser == null) _show(_plain(widget.value));
    } else if (_editable) {
      _settle(false);
    }
  }

  void _report(num? next) {
    if (next == _current) return;
    _current = next;
    widget.onChanged?.call(next);
  }

  // An app may keep its value or give another one: after the next frame the field shows what the app says.
  void _sync() => WidgetsBinding.instance.addPostFrameCallback((_) {
    if (!mounted) return;
    _current = toNumberValue(widget.value);
    _show(_focus.hasFocus ? _editing(_current) : _display(_current));
  });

  num? _settle(bool stays) {
    final next = settledNumber(_text.text, _current, _limits, _read);
    _show(stays && widget.formatter == null ? _plain(next) : _display(next));
    _report(next);
    _sync();
    return next;
  }

  void _typed(String text) {
    final typed = typedNumber(text, _limits, _read);
    if (typed.report) _report(typed.value);
  }

  num _next(int direction, [num factor = 1]) => stepNumber(toNumberValue(widget.value), direction, widget.step, factor, _limits).value;

  bool _atLimit(int direction) {
    final value = toNumberValue(widget.value);
    return value != null && (direction > 0 ? value >= widget.max : value <= widget.min);
  }

  void _step(int direction, [num factor = 1]) {
    if (!_editable) return;
    final result = stepNumber(toNumberValue(widget.value), direction, widget.step, factor, _limits);
    _show(_focus.hasFocus ? _editing(result.value) : _display(result.value));
    _report(result.value);
    widget.onStep?.call(result.value, result.offset);
    _sync();
  }

  void _hold(int direction) {
    _stop();
    _step(direction);
    _repeat = Timer.periodic(const Duration(milliseconds: 100), (_) {
      if (!mounted || !_editable || _atLimit(direction)) return _stop();
      _step(direction);
    });
  }

  void _stop() {
    _repeat?.cancel();
    _repeat = null;
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    final up = event.logicalKey == LogicalKeyboardKey.arrowUp;
    if (!widget.keyboard || event is KeyUpEvent || (!up && event.logicalKey != LogicalKeyboardKey.arrowDown)) return KeyEventResult.ignored;
    _step(up ? 1 : -1, HardwareKeyboard.instance.isShiftPressed ? 10 : 1);
    return KeyEventResult.handled;
  }

  Widget _button(BuildContext context, int direction) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final enabled = _editable && !_atLimit(direction);
    final line = BorderSide(color: colors.border);
    return Semantics(
      container: true,
      button: true,
      enabled: enabled,
      label: direction > 0 ? texts('ispa.input-number.increase', 'Increase') : texts('ispa.input-number.decrease', 'Decrease'),
      child: Listener(
        onPointerUp: (_) => _stop(),
        onPointerCancel: (_) => _stop(),
        child: IspaPressable(
          enabled: enabled,
          // The keyboard steps with the arrow keys.
          canRequestFocus: false,
          onPressed: () => _step(direction),
          onLongPress: () => _hold(direction),
          builder: (context, state) => Container(
            width: theme.tapTarget,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: state.active ? colors.surfaceSunken : null,
              border: BorderDirectional(start: direction > 0 ? line : BorderSide.none, end: direction < 0 ? line : BorderSide.none),
            ),
            child: IIcon(
              direction > 0 ? IspaIcons.plus : IspaIcons.minus,
              size: widget.size.icon,
              color: !enabled ? colors.borderStrong : (state.active ? colors.primaryInk : colors.inkMuted),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final field = IspaField.of(context, label: widget.label, status: widget.status);
    final size = widget.size;
    final enabled = widget.onChanged != null;
    // As tall as a finger needs in every size, because the field has two buttons inside.
    final height = math.max(size.height, theme.tapTarget);
    final radius = Radius.circular(theme.radius);
    final before = widget.addonBefore != null;
    final after = widget.addonAfter != null;

    final input = ListenableBuilder(
      listenable: _text,
      builder: (context, editable) {
        // An empty field has no value to adjust, which the semantics of Flutter require; the two buttons still step it.
        final steps = _editable && _text.text.isNotEmpty;
        return Semantics(
          label: field.label,
          hint: field.message ?? widget.placeholder,
          isRequired: field.required ? true : null,
          validationResult: field.validation,
          // The value is that of the editable. Given here as well, the two would not join, and the field would have no name.
          increasedValue: steps ? _display(_next(1)) : null,
          decreasedValue: steps ? _display(_next(-1)) : null,
          onIncrease: steps ? () => _step(1) : null,
          onDecrease: steps ? () => _step(-1) : null,
          child: editable,
        );
      },
      child: Focus(
        canRequestFocus: false,
        skipTraversal: true,
        onKeyEvent: _key,
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: widget.controls ? 4 : size.padding, vertical: 12),
          child: Center(
            child: IspaEditable(
              controller: _text,
              focusNode: _focus,
              style: theme.text(size.fontSize, color: enabled ? colors.ink : colors.inkFaint, height: 1.4, tabular: true),
              placeholder: widget.placeholder,
              enabled: enabled,
              readOnly: widget.readOnly,
              textAlign: widget.controls ? TextAlign.center : TextAlign.start,
              autocorrect: false,
              enableSuggestions: false,
              keyboardType: TextInputType.numberWithOptions(decimal: widget.precision != 0, signed: widget.min < 0),
              textInputAction: TextInputAction.done,
              onChanged: _typed,
              onSubmitted: (_) {
                final next = _settle(true);
                widget.onSubmitted?.call(next);
              },
              // A number keyboard of a phone may have no key to leave the field.
              onTapOutside: (_) => _focus.unfocus(),
            ),
          ),
        ),
      ),
    );

    final box = MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: IspaFieldBox(
        size: size,
        status: field.status,
        enabled: enabled,
        focused: _focus.hasFocus,
        hovered: _hovered,
        padding: EdgeInsets.zero,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        borderRadius: BorderRadiusDirectional.horizontal(
          start: before ? Radius.zero : radius,
          end: after ? Radius.zero : radius,
        ).resolve(Directionality.of(context)),
        children: [
          if (widget.controls) _button(context, -1),
          Expanded(
            child: IspaEditableArea(
              focusNode: _focus,
              enabled: enabled,
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: height),
                child: input,
              ),
            ),
          ),
          if (widget.controls) _button(context, 1),
        ],
      ),
    );

    Widget addon(Widget child, {required bool start}) => Container(
      constraints: BoxConstraints(minHeight: size.height),
      alignment: Alignment.center,
      padding: EdgeInsets.symmetric(horizontal: size.padding),
      decoration: BoxDecoration(
        color: colors.surfaceSunken,
        borderRadius: BorderRadiusDirectional.horizontal(start: start ? radius : Radius.zero, end: start ? Radius.zero : radius),
        border: Border.all(color: colors.borderStrong),
      ),
      child: IconTheme(
        data: IconThemeData(size: size.icon, color: colors.inkMuted),
        child: DefaultTextStyle(
          style: theme.text(size.fontSize, color: colors.inkMuted),
          child: child,
        ),
      ),
    );

    // Wider with large text, so that the number keeps its room between the buttons. What stands beside the field comes on top.
    final short = (widget.controls ? theme.tapTarget * 2 : 0) + IspaTheme.textScalerOf(context).scale(size.fontSize) * 5.25;
    return TextFieldTapRegion(
      child: SizedBox(
        width: widget.width,
        child: IntrinsicWidth(
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (widget.addonBefore case final child?) addon(child, start: true),
                Expanded(
                  child: SizedBox(width: short, child: box),
                ),
                if (widget.addonAfter case final child?) addon(child, start: false),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
