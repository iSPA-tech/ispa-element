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
    final spec = TimeSpec(
      format: _format,
      use12Hours: widget.use12Hours,
      hourStep: widget.hourStep,
      minuteStep: widget.minuteStep,
      secondStep: widget.secondStep,
    );
    // It starts at the value, or now; nothing is set before OK.
    final draft = ValueNotifier(spec.snap(widget.value ?? ITime.of(DateTime.now())));
    setState(() => _open = true);
    widget.onOpenChange?.call(true);
    await showPickerSheet(
      context,
      title: title,
      changes: draft,
      body: (sheet) => TimeWheels(spec: spec, value: draft.value, onChanged: (time) => draft.value = time),
      footer: (sheet) {
        final texts = IspaTheme.textsOf(sheet);
        return pickerFooter(
          start: IButton(
            variant: IButtonVariant.link,
            onPressed: () => draft.value = spec.snap(ITime.of(DateTime.now())),
            child: Text(texts('ispa.timepicker.now', 'Now')),
          ),
          end: IButton(
            variant: IButtonVariant.primary,
            onPressed: () {
              Navigator.of(sheet).pop();
              if (!mounted) return;
              widget.onChanged?.call(draft.value);
              widget.onOk?.call(draft.value);
            },
            child: Text(texts('ispa.datepicker.ok', 'OK')),
          ),
        );
      },
    );
    if (!mounted) return;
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
