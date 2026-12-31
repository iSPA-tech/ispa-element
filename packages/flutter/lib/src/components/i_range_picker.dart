import 'package:flutter/widgets.dart';

import '../core/calendar.dart';
import '../foundation/calendar_panel.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';

export '../core/calendar.dart' show IspaPicker;

/// A start day and an end day.
@immutable
class IDateRange {
  const IDateRange(this.start, this.end);

  final DateTime start;
  final DateTime end;

  @override
  bool operator ==(Object other) => other is IDateRange && other.start == start && other.end == end;

  @override
  int get hashCode => Object.hash(start, end);

  @override
  String toString() => 'IDateRange($start, $end)';
}

const _arrow = IspaIconData('M3 10h14M12 5l5 5-5 5', stroke: 1.5);

/// Field that chooses a start day and an end day from one calendar in a sheet, with presets and an optional time.
///
/// Contract: packages/contracts/components/range-picker.md
class IRangePicker extends StatefulWidget {
  const IRangePicker({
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
    this.separator,
    this.presets = const [],
    this.disabledStart = false,
    this.disabledEnd = false,
    this.weekStart,
    this.size = IspaSize.base,
    this.status,
    this.label,
    this.focusNode,
    this.suffixIcon,
    this.onOpenChange,
    this.onOk,
  });

  /// Local dates. With [showTime] their times count too. Dates in UTC show their UTC day and time, and the answer is in UTC then.
  final IDateRange? value;

  /// Null disables the field. The start it gives is never after the end.
  final ValueChanged<IDateRange?>? onChanged;

  /// A week, month, quarter or year is given as its first day.
  final IspaPicker picker;

  /// Tokens such as `DD/MM/YYYY`; null writes the dates as the locale does.
  final String? format;

  /// The first and the last day that can be chosen.
  final DateTime? min;
  final DateTime? max;
  final bool Function(DateTime date)? disabledDate;
  final bool showTime;

  /// The time wheels of [showTime], as tokens: `HH:mm` has no seconds. Null is `HH:mm:ss`.
  final String? timeFormat;
  final bool use12Hours;
  final int hourStep;
  final int minuteStep;
  final int secondStep;
  final bool allowClear;

  /// The names of the two ends.
  final (String, String)? placeholder;

  /// Between the two values; an arrow when left out.
  final String? separator;
  final List<({String label, IDateRange value})> presets;

  /// One end that cannot be changed.
  final bool disabledStart;
  final bool disabledEnd;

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

  /// The range was confirmed with OK.
  final ValueChanged<IDateRange>? onOk;

  @override
  State<IRangePicker> createState() => _IRangePickerState();
}

typedef _Draft = ({DateTime? start, DateTime? end, int active});

class _IRangePickerState extends State<IRangePicker> {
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

  // A value in UTC stays in UTC: what the app gets has the day and the time that the person saw.
  DateTime _at(DateTime day, [ITime time = const ITime(0, 0)]) => (widget.value?.start.isUtc ?? false)
      ? DateTime.utc(day.year, day.month, day.day, time.hour, time.minute, time.second)
      : DateTime(day.year, day.month, day.day, time.hour, time.minute, time.second);

  static IDateRange _sorted(DateTime a, DateTime b) => a.isAfter(b) ? IDateRange(b, a) : IDateRange(a, b);

  String _text(BuildContext context, DateTime date) => dateText(
    date,
    IspaTheme.localeOf(context),
    format: widget.format,
    picker: widget.picker,
    timeFormat: _time ? _timeFormat : null,
    use12Hours: widget.use12Hours,
  );

  (String, String) _names(BuildContext context) {
    final texts = IspaTheme.textsOf(context);
    return widget.placeholder ?? (texts('ispa.rangepicker.start', 'Start date'), texts('ispa.rangepicker.end', 'End date'));
  }

  // A tapped day goes to the active end. A new start asks for a new end, unless the end was chosen first.
  _Draft _choose(_Draft draft, DateTime day) {
    final end = draft.active;
    final old = end == 0 ? draft.start : draft.end;
    final date = _time && old != null ? _at(day, ITime.of(old)) : _at(day);
    var start = end == 0 ? date : draft.start;
    var finish = end == 1 ? date : (draft.start == null || widget.disabledEnd ? draft.end : null);
    if (start != null && finish != null && compareDay(start, finish) > 0) {
      // A swap would move an end that cannot change, so such a day is not taken.
      if (widget.disabledStart || widget.disabledEnd) return draft;
      (start, finish) = (finish, start);
    }
    final next = widget.disabledStart ? 1 : (widget.disabledEnd ? 0 : 1 - end);
    return (start: start, end: finish, active: next);
  }

  Future<void> _show(String title) async {
    final value = widget.value;
    final first = widget.disabledStart ? 1 : 0;
    final draft = ValueNotifier<_Draft>((start: value?.start, end: value?.end, active: first));
    // A press on an end shows its month.
    var view = (first == 0 ? value?.start : value?.end) ?? openingDate(widget.min, widget.max);
    var jump = 0;
    void commit(BuildContext sheet, IDateRange range) {
      Navigator.of(sheet).pop();
      if (mounted) widget.onChanged?.call(range);
    }

    setState(() => _open = true);
    widget.onOpenChange?.call(true);
    await showPickerSheet<void>(
      context,
      title: title,
      changes: draft,
      body: (sheet) {
        final (:start, :end, :active) = draft.value;
        final current = active == 0 ? start : end;
        final shownTime = _spec.snap(ITime.of(current ?? DateTime.now()));
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (!widget.disabledStart && !widget.disabledEnd)
              PickerPresets<IDateRange>(
                presets: widget.presets,
                blocked: (range) => [range.start, range.end].any((date) => presetBlocked(widget.picker, date, _blocked)),
                onPick: (range) => commit(sheet, range),
              ),
            RangeTabs(
              names: _names(sheet),
              values: (start == null ? null : _text(sheet, start), end == null ? null : _text(sheet, end)),
              active: active,
              enabled: (!widget.disabledStart, !widget.disabledEnd),
              onTap: (to) {
                final date = to == 0 ? start : end;
                if (date != null) {
                  view = date;
                  jump++;
                }
                draft.value = (start: draft.value.start, end: draft.value.end, active: to);
              },
            ),
            CalendarPanel(
              key: ValueKey(jump),
              picker: widget.picker,
              initial: view,
              selected: widget.picker == IspaPicker.date || widget.picker == IspaPicker.week ? null : current,
              rangeStart: start,
              rangeEnd: end,
              blocked: _blocked,
              weekStart: widget.weekStart,
              onPick: (day) => draft.value = _choose(draft.value, day),
            ),
            if (_time && current != null) ...[
              const SizedBox(height: 8),
              TimeWheels(
                // Each end has wheels of its own, so that one that still turns does not turn the other end.
                key: ValueKey(('time', active)),
                spec: _spec,
                value: shownTime,
                rows: 3,
                onChanged: (time) {
                  final now = draft.value;
                  draft.value = (
                    start: active == 0 ? _at(now.start ?? current, time) : now.start,
                    end: active == 1 ? _at(now.end ?? current, time) : now.end,
                    active: now.active,
                  );
                },
              ),
            ],
          ],
        );
      },
      footer: (sheet) {
        final (:start, :end, active: _) = draft.value;
        return pickerFooter(
          end: IButton(
            variant: IButtonVariant.primary,
            onPressed: start == null || end == null
                ? null
                : () {
                    final range = _sorted(start, end);
                    commit(sheet, range);
                    if (mounted) widget.onOk?.call(range);
                  },
            child: Text(IspaTheme.textsOf(sheet)('ispa.datepicker.ok', 'OK')),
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
    final enabled = widget.onChanged != null && !(widget.disabledStart && widget.disabledEnd);
    final names = _names(context);
    final start = value == null ? null : _text(context, value.start);
    final end = value == null ? null : _text(context, value.end);
    final faint = value == null ? TextStyle(color: theme.colors.inkFaint) : null;
    final label = IspaField.of(context, label: widget.label).label;
    final separator = widget.separator;
    return IspaPickerField(
      onPressed: () => _show(label ?? texts('ispa.datepicker.calendar', 'Calendar')),
      value: value == null ? '${names.$1}, ${names.$2}' : '${names.$1} $start, ${names.$2} $end',
      label: widget.label,
      expanded: _open,
      size: widget.size,
      status: widget.status,
      enabled: enabled,
      focusNode: widget.focusNode,
      suffix: widget.suffixIcon ?? const IIcon(IspaIcons.calendar),
      onClear: widget.allowClear && value != null && enabled && !widget.disabledStart && !widget.disabledEnd
          ? () => widget.onChanged?.call(null)
          : null,
      clearLabel: texts('ispa.datepicker.clear', 'Clear'),
      // The two values go under each other where the field is too narrow for them.
      child: Wrap(
        spacing: 8,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          Text(start ?? names.$1, style: faint),
          if (separator != null)
            Text(separator, style: TextStyle(color: theme.colors.inkFaint))
          else
            Transform.flip(
              flipX: Directionality.of(context) == TextDirection.rtl,
              child: IIcon(_arrow, size: widget.size.icon, color: theme.colors.inkFaint),
            ),
          Text(end ?? names.$2, style: faint),
        ],
      ),
    );
  }
}
