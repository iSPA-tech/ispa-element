import 'package:flutter/widgets.dart';

import '../core/calendar.dart';
import '../foundation/calendar_panel.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';

export '../core/calendar.dart' show IspaPicker;

/// Field that chooses a day, week, month, quarter or year from a calendar in a sheet, with presets and an optional time.
///
/// Contract: packages/contracts/components/date-picker.md
class IDatePicker extends StatefulWidget {
  const IDatePicker({
    super.key,
    required this.value,
    required this.onChanged,
    this.picker = IspaPicker.date,
    this.format,
    this.min,
    this.max,
    this.disabledDate,
    this.showTime = false,
    this.timeFormat,
    this.use12Hours = false,
    this.hourStep = 1,
    this.minuteStep = 1,
    this.secondStep = 1,
    this.allowClear = true,
    this.placeholder,
    this.presets = const [],
    this.weekStart,
    this.size = IspaSize.base,
    this.status,
    this.label,
    this.focusNode,
    this.suffixIcon,
    this.onOpenChange,
    this.onOk,
  });

  /// A local date. With [showTime] its time counts too.
  final DateTime? value;

  /// Null disables the field.
  final ValueChanged<DateTime?>? onChanged;

  /// A week, month, quarter or year is given as its first day.
  final IspaPicker picker;

  /// Tokens such as `DD/MM/YYYY`; null writes the date as the locale does.
  final String? format;

  /// The first and the last day that can be chosen.
  final DateTime? min;
  final DateTime? max;
  final bool Function(DateTime date)? disabledDate;

  /// Adds time wheels to a day picker; the value is then confirmed with OK.
  final bool showTime;

  /// The time wheels of [showTime], as tokens: `HH:mm` has no seconds. Null is `HH:mm:ss`.
  final String? timeFormat;
  final bool use12Hours;
  final int hourStep;
  final int minuteStep;
  final int secondStep;
  final bool allowClear;
  final String? placeholder;
  final List<({String label, DateTime value})> presets;

  /// 0 Sunday to 6 Saturday; null takes the one of the locale.
  final int? weekStart;
  final IspaSize size;
  final IspaStatus? status;

  /// What a screen reader says, for a field without a form item around it.
  final String? label;
  final FocusNode? focusNode;

  /// In place of the calendar icon.
  final Widget? suffixIcon;
  final ValueChanged<bool>? onOpenChange;

  /// A value with a time was confirmed.
  final ValueChanged<DateTime>? onOk;

  @override
  State<IDatePicker> createState() => _IDatePickerState();
}

class _IDatePickerState extends State<IDatePicker> {
  bool _open = false;

  bool get _time => widget.showTime && widget.picker == IspaPicker.date;

  String get _timeFormat => widget.timeFormat ?? 'HH:mm:ss';

  TimeSpec get _spec => TimeSpec(
    format: _timeFormat,
    use12Hours: widget.use12Hours,
    hourStep: widget.hourStep,
    minuteStep: widget.minuteStep,
    secondStep: widget.secondStep,
  );

  bool _blocked(DateTime first, DateTime last) => periodBlocked(first, last, widget.min, widget.max, widget.disabledDate);

  static DateTime _at(DateTime day, ITime time) => DateTime(day.year, day.month, day.day, time.hour, time.minute, time.second);

  Future<void> _show(String title) async {
    final value = widget.value;
    final initial = value ?? openingDate(widget.min, widget.max);
    // With a time: what OK would give. The wheels start at the time of the value, or now.
    final draft = ValueNotifier<({DateTime? day, ITime time})>((day: value, time: _spec.snap(ITime.of(value ?? DateTime.now()))));
    var jump = 0;
    var view = initial;
    setState(() => _open = true);
    widget.onOpenChange?.call(true);
    await showPickerSheet(
      context,
      title: title,
      changes: draft,
      body: (sheet) {
        void commit(DateTime date) {
          Navigator.of(sheet).pop();
          if (mounted) widget.onChanged?.call(date);
        }

        final day = _time ? draft.value.day : value;
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            PickerPresets<DateTime>(presets: widget.presets, onPick: commit),
            CalendarPanel(
              key: ValueKey(jump),
              picker: widget.picker,
              initial: view,
              selected: day,
              rangeStart: widget.picker == IspaPicker.week ? day : null,
              rangeEnd: widget.picker == IspaPicker.week && day != null ? addDays(day, 6) : null,
              blocked: _blocked,
              weekStart: widget.weekStart,
              onPick: (picked) {
                if (_time) {
                  draft.value = (day: picked, time: draft.value.time);
                } else {
                  // A day keeps the time of the current value.
                  commit(widget.picker == IspaPicker.date && value != null ? _at(picked, ITime.of(value)) : picked);
                }
              },
            ),
            if (_time) ...[
              const SizedBox(height: 8),
              TimeWheels(
                spec: _spec,
                value: draft.value.time,
                rows: 3,
                onChanged: (time) => draft.value = (day: draft.value.day, time: time),
              ),
            ],
          ],
        );
      },
      footer: (sheet) {
        if (widget.picker != IspaPicker.date) return null;
        final texts = IspaTheme.textsOf(sheet);
        final now = DateTime.now();
        final today = startOfDay(now);
        final can = !_blocked(today, today);
        if (!_time) {
          return pickerFooter(
            start: IButton(
              variant: IButtonVariant.link,
              onPressed: !can
                  ? null
                  : () {
                      Navigator.of(sheet).pop();
                      if (mounted) widget.onChanged?.call(value == null ? today : _at(today, ITime.of(value)));
                    },
              child: Text(texts('ispa.datepicker.today', 'Today')),
            ),
          );
        }
        final day = draft.value.day;
        return pickerFooter(
          start: IButton(
            variant: IButtonVariant.link,
            onPressed: !can
                ? null
                : () {
                    jump++;
                    view = today;
                    draft.value = (day: today, time: _spec.snap(ITime.of(now)));
                  },
            child: Text(texts('ispa.timepicker.now', 'Now')),
          ),
          end: IButton(
            variant: IButtonVariant.primary,
            onPressed: day == null
                ? null
                : () {
                    final date = _at(day, draft.value.time);
                    Navigator.of(sheet).pop();
                    if (!mounted) return;
                    widget.onChanged?.call(date);
                    widget.onOk?.call(date);
                  },
            child: Text(texts('ispa.datepicker.ok', 'OK')),
          ),
        );
      },
    );
    // The sheet is still moving out and reads the draft, so it is not disposed here; nothing else holds it.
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
    final placeholder = widget.placeholder ?? texts('ispa.datepicker.placeholder', 'Select date');
    final text = value == null
        ? null
        : dateText(
            value,
            IspaTheme.localeOf(context),
            format: widget.format,
            picker: widget.picker,
            timeFormat: _time ? _timeFormat : null,
            use12Hours: widget.use12Hours,
          );
    final label = IspaField.of(context, label: widget.label).label;
    return IspaPickerField(
      onPressed: () => _show(label ?? texts('ispa.datepicker.calendar', 'Calendar')),
      value: text ?? placeholder,
      label: widget.label,
      expanded: _open,
      size: widget.size,
      status: widget.status,
      enabled: enabled,
      focusNode: widget.focusNode,
      suffix: widget.suffixIcon ?? const IIcon(IspaIcons.calendar),
      onClear: widget.allowClear && value != null && enabled ? () => widget.onChanged?.call(null) : null,
      clearLabel: texts('ispa.datepicker.clear', 'Clear'),
      child: Text(text ?? placeholder, style: text == null ? TextStyle(color: theme.colors.inkFaint) : null),
    );
  }
}
