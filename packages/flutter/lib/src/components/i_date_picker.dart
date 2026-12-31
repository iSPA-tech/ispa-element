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

  /// A local date. With [showTime] its time counts too. A date in UTC shows its UTC day and time, and the answer is in UTC then: pass
  /// `value.toLocal()` to show the time of the person.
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

  Future<void> _show(String title) async {
    setState(() => _open = true);
    widget.onOpenChange?.call(true);
    final chosen = await _pickDate(
      context,
      title: title,
      value: widget.value,
      picker: widget.picker,
      min: widget.min,
      max: widget.max,
      disabledDate: widget.disabledDate,
      time: _time
          ? TimeSpec(
              format: _timeFormat,
              use12Hours: widget.use12Hours,
              hourStep: widget.hourStep,
              minuteStep: widget.minuteStep,
              secondStep: widget.secondStep,
            )
          : null,
      presets: widget.presets,
      weekStart: widget.weekStart,
    );
    if (!mounted) return;
    if (chosen != null) {
      widget.onChanged?.call(chosen.date);
      if (chosen.confirmed) widget.onOk?.call(chosen.date);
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

/// Opens the calendar of an [IDatePicker] from anything that can be pressed, and gives the chosen day, or null when it was closed.
///
/// With [showTime] the answer has a time and is given by OK; [timeFormat] is `HH:mm:ss` or, without seconds, `HH:mm`. The answer keeps the
/// time of [value] otherwise. [title] is what stands over the calendar.
Future<DateTime?> showIspaDatePicker(
  BuildContext context, {
  DateTime? value,
  String? title,
  IspaPicker picker = IspaPicker.date,
  DateTime? min,
  DateTime? max,
  bool Function(DateTime date)? disabledDate,
  bool showTime = false,
  String timeFormat = 'HH:mm:ss',
  int minuteStep = 1,
  int? weekStart,
}) async => (await _pickDate(
  context,
  title: title ?? IspaTheme.textsOf(context)('ispa.datepicker.placeholder', 'Select date'),
  value: value,
  picker: picker,
  min: min,
  max: max,
  disabledDate: disabledDate,
  time: showTime && picker == IspaPicker.date ? TimeSpec(format: timeFormat, minuteStep: minuteStep) : null,
  weekStart: weekStart,
))?.date;

/// The sheet with the calendar. With [time] it has wheels too, and OK confirms.
Future<({DateTime date, bool confirmed})?> _pickDate(
  BuildContext context, {
  required String title,
  required DateTime? value,
  required IspaPicker picker,
  required DateTime? min,
  required DateTime? max,
  required bool Function(DateTime date)? disabledDate,
  required TimeSpec? time,
  List<({String label, DateTime value})> presets = const [],
  required int? weekStart,
}) {
  // A value in UTC stays in UTC: what the app gets has the day and the time that the person saw.
  final utc = value?.isUtc ?? false;
  DateTime at(DateTime day, [ITime time = const ITime(0, 0)]) => utc
      ? DateTime.utc(day.year, day.month, day.day, time.hour, time.minute, time.second)
      : DateTime(day.year, day.month, day.day, time.hour, time.minute, time.second);
  bool blocked(DateTime first, DateTime last) => periodBlocked(first, last, min, max, disabledDate);

  // With a time: what OK would give. The wheels start at the time of the value, or now. The sheet still reads it while it moves out, so it is
  // not disposed here; nothing else holds it.
  final start = ITime.of(value ?? DateTime.now());
  // `turn` goes up with Now, which shows its month and ends the turn of a wheel, also when the day and the time stay the same.
  final draft = ValueNotifier<({DateTime? day, ITime time, int turn})>((day: value, time: time?.snap(start) ?? start, turn: 0));
  var view = value ?? openingDate(min, max);
  return showPickerSheet(
    context,
    title: title,
    changes: draft,
    body: (sheet) {
      void commit(DateTime date) => Navigator.of(sheet).pop((date: date, confirmed: false));

      final day = time == null ? value : draft.value.day;
      final turn = draft.value.turn;
      return Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          PickerPresets<DateTime>(presets: presets, blocked: (date) => presetBlocked(picker, date, blocked), onPick: commit),
          CalendarPanel(
            key: ValueKey(turn),
            picker: picker,
            initial: view,
            selected: day,
            rangeStart: picker == IspaPicker.week ? day : null,
            rangeEnd: picker == IspaPicker.week && day != null ? addDays(day, 6) : null,
            blocked: blocked,
            weekStart: weekStart,
            onPick: (picked) {
              if (time != null) {
                draft.value = (day: picked, time: draft.value.time, turn: draft.value.turn);
              } else {
                // A day keeps the time of the current value.
                commit(picker == IspaPicker.date && value != null ? at(picked, ITime.of(value)) : at(picked));
              }
            },
          ),
          if (time != null) ...[
            const SizedBox(height: 8),
            TimeWheels(
              key: ValueKey(('time', turn)),
              spec: time,
              value: draft.value.time,
              rows: 3,
              onChanged: (chosen) {
                if (turn == draft.value.turn) draft.value = (day: draft.value.day, time: chosen, turn: turn);
              },
            ),
          ],
        ],
      );
    },
    footer: (sheet) {
      if (picker != IspaPicker.date) return null;
      final texts = IspaTheme.textsOf(sheet);
      // Now is a moment, so it is told in the zone of the value. Today is the day of the person, the one that the calendar marks.
      final now = utc && time != null ? DateTime.now().toUtc() : DateTime.now();
      final today = startOfDay(now);
      final can = !blocked(today, today);
      if (time == null) {
        return pickerFooter(
          start: IButton(
            variant: IButtonVariant.link,
            onPressed: can
                ? () => Navigator.of(sheet).pop((date: value == null ? today : at(today, ITime.of(value)), confirmed: false))
                : null,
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
                  view = today;
                  draft.value = (day: today, time: time.snap(ITime.of(now)), turn: draft.value.turn + 1);
                },
          child: Text(texts('ispa.timepicker.now', 'Now')),
        ),
        end: IButton(
          variant: IButtonVariant.primary,
          onPressed: day == null ? null : () => Navigator.of(sheet).pop((date: at(day, draft.value.time), confirmed: true)),
          child: Text(texts('ispa.datepicker.ok', 'OK')),
        ),
      );
    },
  );
}
