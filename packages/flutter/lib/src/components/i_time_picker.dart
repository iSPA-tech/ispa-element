import 'package:flutter/widgets.dart';

import '../core/calendar.dart';
import '../foundation/calendar_panel.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';

export '../foundation/calendar_panel.dart' show ITime;

/// Field that chooses a time of day with wheels in a sheet, on a 12 or 24 hour clock and in steps.
///
/// Contract: packages/contracts/components/time-picker.md
class ITimePicker extends StatefulWidget {
  const ITimePicker({
    super.key,
    required this.value,
    required this.onChanged,
    this.format,
    this.use12Hours = false,
    this.hourStep = 1,
    this.minuteStep = 1,
    this.secondStep = 1,
    this.allowClear = true,
    this.placeholder,
    this.size = IspaSize.base,
    this.status,
    this.label,
    this.focusNode,
    this.suffixIcon,
    this.onOpenChange,
    this.onOk,
  });

  final ITime? value;

  /// Null disables the field.
  final ValueChanged<ITime?>? onChanged;

  /// Tokens such as `HH:mm`; the wheels come from them. Null is `HH:mm:ss`, or `hh:mm:ss A` with [use12Hours].
  final String? format;
  final bool use12Hours;
  final int hourStep;
  final int minuteStep;
  final int secondStep;
  final bool allowClear;
  final String? placeholder;
  final IspaSize size;
  final IspaStatus? status;

  /// What a screen reader says, for a field without a form item around it.
  final String? label;
  final FocusNode? focusNode;

  /// In place of the clock icon.
  final Widget? suffixIcon;
  final ValueChanged<bool>? onOpenChange;

  /// The time was confirmed with OK.
  final ValueChanged<ITime>? onOk;

  @override
  State<ITimePicker> createState() => _ITimePickerState();
}

class _ITimePickerState extends State<ITimePicker> {
  bool _open = false;

  String get _format => widget.format ?? (widget.use12Hours ? 'hh:mm:ss A' : 'HH:mm:ss');

  Future<void> _show(String title) async {
    setState(() => _open = true);
    widget.onOpenChange?.call(true);
    final chosen = await _pickTime(
      context,
      title: title,
      value: widget.value,
      spec: TimeSpec(
        format: _format,
        use12Hours: widget.use12Hours,
        hourStep: widget.hourStep,
        minuteStep: widget.minuteStep,
        secondStep: widget.secondStep,
      ),
    );
    if (!mounted) return;
    if (chosen != null) {
      widget.onChanged?.call(chosen);
      widget.onOk?.call(chosen);
    }
    setState(() => _open = false);
    widget.onOpenChange?.call(false);
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final value = widget.value;
    final enabled = widget.onChanged != null;
    final placeholder = widget.placeholder ?? texts('ispa.timepicker.placeholder', 'Select time');
    final text = value == null
        ? null
        : formatDate(DateTime(2000, 1, 1, value.hour, value.minute, value.second), _format, knownLocale(IspaTheme.localeOf(context)));
    final label = IspaField.of(context, label: widget.label).label;
    return IspaPickerField(
      onPressed: () => _show(label ?? placeholder),
      value: text ?? placeholder,
      label: widget.label,
      expanded: _open,
      size: widget.size,
      status: widget.status,
      enabled: enabled,
      focusNode: widget.focusNode,
      suffix: widget.suffixIcon ?? const IIcon(IspaIcons.clock),
      onClear: widget.allowClear && value != null && enabled ? () => widget.onChanged?.call(null) : null,
      clearLabel: texts('ispa.timepicker.clear', 'Clear'),
      child: Text(text ?? placeholder, style: text == null ? TextStyle(color: theme.colors.inkFaint) : null),
    );
  }
}

/// Opens the wheels of an [ITimePicker] from anything that can be pressed, and gives the time that OK confirms, or null when it was closed.
///
/// [format] says which wheels there are: `HH:mm` has no seconds, and `hh:mm A` has 12 hours. [title] is what stands over the wheels.
Future<ITime?> showIspaTimePicker(BuildContext context, {ITime? value, String? title, String format = 'HH:mm', int minuteStep = 1}) =>
    _pickTime(
      context,
      title: title ?? IspaTheme.textsOf(context)('ispa.timepicker.placeholder', 'Select time'),
      value: value,
      spec: TimeSpec(format: format, minuteStep: minuteStep),
    );

Future<ITime?> _pickTime(BuildContext context, {required String title, required ITime? value, required TimeSpec spec}) {
  // It starts at the value, or now; nothing is set before OK. The sheet still reads it while it moves out, so it is not disposed here.
  // `turn` goes up with Now, which ends the turn of a wheel, also when the time stays the same.
  final draft = ValueNotifier((time: spec.snap(value ?? ITime.of(DateTime.now())), turn: 0));
  return showPickerSheet(
    context,
    title: title,
    changes: draft,
    body: (sheet) {
      final (:time, :turn) = draft.value;
      return TimeWheels(
        key: ValueKey(turn),
        spec: spec,
        value: time,
        onChanged: (time) {
          if (turn == draft.value.turn) draft.value = (time: time, turn: turn);
        },
      );
    },
    footer: (sheet) {
      final texts = IspaTheme.textsOf(sheet);
      return pickerFooter(
        start: IButton(
          variant: IButtonVariant.link,
          onPressed: () => draft.value = (time: spec.snap(ITime.of(DateTime.now())), turn: draft.value.turn + 1),
          child: Text(texts('ispa.timepicker.now', 'Now')),
        ),
        end: IButton(
          variant: IButtonVariant.primary,
          onPressed: () => Navigator.of(sheet).pop(draft.value.time),
          child: Text(texts('ispa.datepicker.ok', 'OK')),
        ),
      );
    },
  );
}
