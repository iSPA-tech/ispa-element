import 'package:flutter/widgets.dart';

import '../core/calendar.dart';
import '../foundation/calendar_panel.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';

export '../foundation/calendar_panel.dart' show ITime;

/// A start time and an end time of one day.
@immutable
class ITimeRange {
  const ITimeRange(this.start, this.end);

  final ITime start;
  final ITime end;

  @override
  bool operator ==(Object other) => other is ITimeRange && other.start == start && other.end == end;

  @override
  int get hashCode => Object.hash(start, end);

  @override
  String toString() => '$start - $end';
}

const _arrow = IspaIconData('M3 10h14M12 5l5 5-5 5', stroke: 1.5);

/// Field that chooses a start time and an end time of day, with the wheels of the time picker in a sheet. An end before the start swaps
/// the two: a range does not run over midnight.
///
/// Contract: packages/contracts/components/time-range-picker.md
class ITimeRangePicker extends StatefulWidget {
  const ITimeRangePicker({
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
    this.separator,
    this.disabledStart = false,
    this.disabledEnd = false,
    this.size = IspaSize.base,
    this.status,
    this.label,
    this.focusNode,
    this.suffixIcon,
    this.onOpenChange,
    this.onOk,
  });

  final ITimeRange? value;

  /// Null disables the field.
  final ValueChanged<ITimeRange?>? onChanged;

  /// Tokens such as `HH:mm`; the wheels come from them. Null is `HH:mm:ss`, or `hh:mm:ss A` with [use12Hours].
  final String? format;
  final bool use12Hours;
  final int hourStep;
  final int minuteStep;
  final int secondStep;
  final bool allowClear;

  /// The names of the two ends.
  final (String, String)? placeholder;

  /// Between the two values; an arrow when left out.
  final String? separator;

  /// One end that cannot be changed.
  final bool disabledStart;
  final bool disabledEnd;
  final IspaSize size;
  final IspaStatus? status;

  /// What a screen reader says, for a field without a form item around it.
  final String? label;
  final FocusNode? focusNode;

  /// In place of the clock icon.
  final Widget? suffixIcon;
  final ValueChanged<bool>? onOpenChange;

  /// The pair was confirmed with OK.
  final ValueChanged<ITimeRange>? onOk;

  @override
  State<ITimeRangePicker> createState() => _ITimeRangePickerState();
}

typedef _Draft = ({ITime? start, ITime? end, int active});

class _ITimeRangePickerState extends State<ITimeRangePicker> {
  bool _open = false;

  String get _format => widget.format ?? (widget.use12Hours ? 'hh:mm:ss A' : 'HH:mm:ss');

  String _text(BuildContext context, ITime time) =>
      formatDate(DateTime(2000, 1, 1, time.hour, time.minute, time.second), _format, knownLocale(IspaTheme.localeOf(context)));

  (String, String) _names(BuildContext context) {
    final texts = IspaTheme.textsOf(context);
    return widget.placeholder ?? (texts('ispa.timepicker.start', 'Start time'), texts('ispa.timepicker.end', 'End time'));
  }

  Future<void> _show(String title) async {
    final spec = TimeSpec(
      format: _format,
      use12Hours: widget.use12Hours,
      hourStep: widget.hourStep,
      minuteStep: widget.minuteStep,
      secondStep: widget.secondStep,
    );
    final draft = ValueNotifier<_Draft>((start: widget.value?.start, end: widget.value?.end, active: widget.disabledStart ? 1 : 0));
    // What the wheels show: the end starts at the start when it has no time of its own.
    ITime shown() {
      final (:start, :end, :active) = draft.value;
      return (active == 0 ? start : end ?? start) ?? spec.snap(ITime.of(DateTime.now()));
    }

    setState(() => _open = true);
    widget.onOpenChange?.call(true);
    await showPickerSheet<void>(
      context,
      title: title,
      changes: draft,
      body: (sheet) {
        final (:start, :end, :active) = draft.value;
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            RangeTabs(
              names: _names(sheet),
              values: (start == null ? null : _text(sheet, start), end == null ? null : _text(sheet, end)),
              active: active,
              enabled: (!widget.disabledStart, !widget.disabledEnd),
              onTap: (to) => draft.value = (start: draft.value.start, end: draft.value.end, active: to),
            ),
            TimeWheels(
              spec: spec,
              value: spec.snap(shown()),
              // Each end has wheels of its own, so that one that still turns does not turn the other end.
              key: ValueKey(active),
              onChanged: (time) {
                final now = draft.value;
                draft.value = (start: active == 0 ? time : now.start, end: active == 1 ? time : now.end, active: now.active);
              },
            ),
          ],
        );
      },
      footer: (sheet) => pickerFooter(
        end: IButton(
          variant: IButtonVariant.primary,
          // OK takes what the wheels show: first the start, which moves to the end, then the end.
          onPressed: () {
            final time = spec.snap(shown());
            var (:start, :end, :active) = draft.value;
            if (active == 0) {
              start = time;
              if (!widget.disabledEnd) {
                draft.value = (start: start, end: end, active: 1);
                return;
              }
            } else {
              end = time;
            }
            if (start == null || end == null) {
              draft.value = (start: start, end: end, active: start == null && !widget.disabledStart ? 0 : active);
              return;
            }
            final range = start.compareTo(end) > 0 ? ITimeRange(end, start) : ITimeRange(start, end);
            Navigator.of(sheet).pop();
            if (!mounted) return;
            widget.onChanged?.call(range);
            widget.onOk?.call(range);
          },
          child: Text(IspaTheme.textsOf(sheet)('ispa.datepicker.ok', 'OK')),
        ),
      ),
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
      onPressed: () => _show(label ?? texts('ispa.timepicker.placeholder', 'Select time')),
      value: value == null ? '${names.$1}, ${names.$2}' : '${names.$1} $start, ${names.$2} $end',
      label: widget.label,
      expanded: _open,
      size: widget.size,
      status: widget.status,
      enabled: enabled,
      focusNode: widget.focusNode,
      suffix: widget.suffixIcon ?? const IIcon(IspaIcons.clock),
      onClear: widget.allowClear && value != null && enabled && !widget.disabledStart && !widget.disabledEnd
          ? () => widget.onChanged?.call(null)
          : null,
      clearLabel: texts('ispa.timepicker.clear', 'Clear'),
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
