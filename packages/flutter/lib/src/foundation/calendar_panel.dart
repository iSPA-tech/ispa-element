import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:intl/intl.dart' show DateFormat, Intl;

import '../components/i_button.dart';
import '../core/calendar.dart';
import '../theme/theme.dart';
import 'icon.dart';
import 'overlay.dart';
import 'pressable.dart';
import 'size.dart';

/// A time of day, without a date.
@immutable
class ITime implements Comparable<ITime> {
  const ITime(this.hour, this.minute, [this.second = 0])
    : assert(hour >= 0 && hour < 24),
      assert(minute >= 0 && minute < 60),
      assert(second >= 0 && second < 60);

  ITime.of(DateTime date) : this(date.hour, date.minute, date.second);

  /// 0 to 23.
  final int hour;
  final int minute;
  final int second;

  int get _seconds => hour * 3600 + minute * 60 + second;

  @override
  int compareTo(ITime other) => _seconds - other._seconds;

  @override
  bool operator ==(Object other) => other is ITime && other._seconds == _seconds;

  @override
  int get hashCode => _seconds;

  /// `HH:mm`, or `HH:mm:ss` when there are seconds.
  @override
  String toString() {
    String two(int n) => '$n'.padLeft(2, '0');
    return '${two(hour)}:${two(minute)}${second == 0 ? '' : ':${two(second)}'}';
  }
}

/// [locale] when the date data knows it, else English. It loads the data.
String knownLocale(String locale) {
  weekStartOf(locale);
  return Intl.verifiedLocale(locale, DateFormat.localeExists, onFailure: (_) => 'en_US')!;
}

/// The text of a date: in [format], or in the way of the locale.
String dateText(
  DateTime d,
  String locale, {
  String? format,
  IspaPicker picker = IspaPicker.date,
  String? timeFormat,
  bool use12Hours = false,
}) {
  final known = knownLocale(locale);
  if (format != null) return formatDate(d, format, known);
  if (picker == IspaPicker.date && timeFormat != null) {
    final day = DateFormat.yMd(known);
    final seconds = timeFormat.contains('s');
    return (use12Hours ? (seconds ? day.add_jms() : day.add_jm()) : (seconds ? day.add_Hms() : day.add_Hm())).format(d);
  }
  return switch (picker) {
    IspaPicker.date => DateFormat.yMd(known).format(d),
    IspaPicker.week => formatDate(d, 'GGGG-[W]WW', known),
    IspaPicker.month => DateFormat.yMMM(known).format(d),
    IspaPicker.quarter => DateFormat.yQQQ(known).format(d),
    IspaPicker.year => DateFormat.y(known).format(d),
  };
}

/// Whether a period from [first] to [last] (one day, a month...) cannot be chosen.
bool periodBlocked(DateTime first, DateTime last, DateTime? min, DateTime? max, bool Function(DateTime date)? disabledDate) =>
    (min != null && compareDay(last, min) < 0) || (max != null && compareDay(first, max) > 0) || (disabledDate?.call(first) ?? false);

/// Today, moved between [min] and [max]: where a calendar without a value opens.
DateTime openingDate(DateTime? min, DateTime? max) {
  final today = startOfDay(DateTime.now());
  if (min != null && compareDay(today, min) < 0) return startOfDay(min);
  if (max != null && compareDay(today, max) > 0) return startOfDay(max);
  return today;
}

/// Opens the sheet of a picker and completes when it is closed.
Future<T?> showPickerSheet<T>(
  BuildContext context, {
  required String? title,
  required Widget Function(BuildContext context) body,
  required Widget? Function(BuildContext context) footer,
  required Listenable changes,
}) => showIspaPanel<T>(
  context,
  label: title,
  builder: (context) => ListenableBuilder(
    listenable: changes,
    builder: (context, _) => IspaSheet(
      title: title,
      showClose: true,
      padding: const EdgeInsets.symmetric(horizontal: 12),
      footer: footer(context),
      child: body(context),
    ),
  ),
);

/// The buttons under a picker: the quiet one at the start, the confirming one at the end.
Widget pickerFooter({Widget? start, Widget? end}) => SizedBox(
  width: double.infinity,
  child: Wrap(
    alignment: start == null ? WrapAlignment.end : WrapAlignment.spaceBetween,
    crossAxisAlignment: WrapCrossAlignment.center,
    spacing: 8,
    children: [?start, ?end],
  ),
);

/// Whether [picker] has no cell to choose for the preset [date]: the same question that the calendar asks for its cells.
bool presetBlocked(IspaPicker picker, DateTime date, bool Function(DateTime first, DateTime last) blocked) {
  final day = startOfDay(date);
  final (from, months) = switch (picker) {
    IspaPicker.date || IspaPicker.week => (0, 0),
    IspaPicker.month => (date.month, 1),
    IspaPicker.quarter => (quarterOf(date) * 3 - 2, 3),
    IspaPicker.year => (1, 12),
  };
  return months == 0 ? blocked(day, day) : blocked(DateTime(date.year, from), DateTime(date.year, from + months, 0));
}

/// Quick choices above a picker. One that is [blocked] cannot be pressed.
class PickerPresets<T> extends StatelessWidget {
  const PickerPresets({super.key, required this.presets, required this.blocked, required this.onPick});

  final List<({String label, T value})> presets;
  final bool Function(T value) blocked;
  final ValueChanged<T> onPick;

  @override
  Widget build(BuildContext context) {
    if (presets.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Semantics(
        container: true,
        explicitChildNodes: true,
        label: IspaTheme.textsOf(context)('ispa.datepicker.presets', 'Presets'),
        child: SizedBox(
          width: double.infinity,
          child: Wrap(
            spacing: 8,
            children: [
              for (final preset in presets)
                IButton(size: IspaSize.sm, onPressed: blocked(preset.value) ? null : () => onPick(preset.value), child: Text(preset.label)),
            ],
          ),
        ),
      ),
    );
  }
}

/// The start and the end of a range, as two tabs above what changes them.
class RangeTabs extends StatelessWidget {
  const RangeTabs({super.key, required this.names, required this.values, required this.active, required this.enabled, required this.onTap});

  final (String, String) names;
  final (String?, String?) values;

  /// 0 the start, 1 the end.
  final int active;
  final (bool, bool) enabled;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    Widget tab(int end) {
      final name = end == 0 ? names.$1 : names.$2;
      final value = end == 0 ? values.$1 : values.$2;
      final on = active == end;
      final can = end == 0 ? enabled.$1 : enabled.$2;
      return Semantics(
        container: true,
        button: true,
        enabled: can,
        selected: on,
        inMutuallyExclusiveGroup: true,
        label: name,
        value: value ?? '',
        child: IspaPressable(
          enabled: can,
          onPressed: () => onTap(end),
          builder: (context, state) => ExcludeSemantics(
            child: IspaFocusRing(
              visible: state.focused,
              radius: theme.radius,
              child: Container(
                width: double.infinity,
                constraints: const BoxConstraints(minHeight: 56),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: on ? colors.primarySoft : null,
                  borderRadius: BorderRadius.circular(theme.radius),
                  border: Border.all(color: on ? colors.primary : colors.borderStrong, width: on ? 2 : 1),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(name, style: theme.text(13, color: on ? colors.primaryInk : colors.inkMuted, height: 1.3)),
                    Text(
                      value ?? '—',
                      style: theme.text(16, weight: FontWeight.w600, color: can ? colors.ink : colors.inkFaint, height: 1.4, tabular: true),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: LayoutBuilder(
        builder: (context, constraints) => constraints.maxWidth < IspaTheme.textScalerOf(context).scale(280)
            ? Column(spacing: 8, children: [tab(0), tab(1)])
            : Row(
                spacing: 8,
                children: [
                  Expanded(child: tab(0)),
                  Expanded(child: tab(1)),
                ],
              ),
      ),
    );
  }
}

enum _Mode { days, months, years }

/// A month of days, with grids of months (or quarters) and years behind its title. It owns the month it shows, not the value.
class CalendarPanel extends StatefulWidget {
  const CalendarPanel({
    super.key,
    this.picker = IspaPicker.date,
    required this.initial,
    this.selected,
    this.rangeStart,
    this.rangeEnd,
    required this.blocked,
    this.weekStart,
    required this.onPick,
  });

  final IspaPicker picker;

  /// The month it opens on.
  final DateTime initial;
  final DateTime? selected;
  final DateTime? rangeStart;
  final DateTime? rangeEnd;
  final bool Function(DateTime first, DateTime last) blocked;

  /// 0 Sunday to 6 Saturday; null takes the one of the locale.
  final int? weekStart;

  /// A day, or the first day of the week, month, quarter or year of the picker.
  final ValueChanged<DateTime> onPick;

  @override
  State<CalendarPanel> createState() => _CalendarPanelState();
}

class _CalendarPanelState extends State<CalendarPanel> {
  late DateTime _view = startOfDay(widget.initial);
  late _Mode _mode = switch (widget.picker) {
    IspaPicker.year => _Mode.years,
    IspaPicker.month || IspaPicker.quarter => _Mode.months,
    _ => _Mode.days,
  };

  int get _firstYear => _view.year ~/ 10 * 10 - 1;

  /// One page back or on: a month of days, a year of months, ten years.
  void _step(int by) => setState(
    () => _view = switch (_mode) {
      _Mode.days => addMonths(_view, by),
      _Mode.months => addYears(_view, by),
      _Mode.years => addYears(_view, by * 10),
    },
  );

  @override
  Widget build(BuildContext context) {
    final rtl = Directionality.of(context) == TextDirection.rtl;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      excludeFromSemantics: true,
      onHorizontalDragEnd: (details) {
        final speed = details.primaryVelocity!;
        if (speed.abs() > 100) _step((speed < 0) != rtl ? 1 : -1);
      },
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [_header(context), if (_mode == _Mode.days) _days(context) else _cells(context)],
      ),
    );
  }

  Widget _header(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final locale = knownLocale(IspaTheme.localeOf(context));
    final rtl = Directionality.of(context) == TextDirection.rtl;
    Widget arrow(IspaIconData icon, String label, VoidCallback onPressed) =>
        IspaIconButton(icon: IIcon(icon), label: label, size: 36, tapTarget: const Size(44, 48), onPressed: onPressed);
    Widget title(String text, String label, _Mode mode) => Semantics(
      container: true,
      button: true,
      liveRegion: true,
      label: label,
      value: text,
      child: IspaPressable(
        onPressed: () => setState(() => _mode = mode),
        builder: (context, state) => ExcludeSemantics(
          child: IspaFocusRing(
            visible: state.focused,
            radius: theme.radius,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
              decoration: BoxDecoration(
                color: state.active ? theme.colors.surfaceSunken : null,
                borderRadius: BorderRadius.circular(theme.radius),
              ),
              child: Text(text, style: theme.text(16, weight: FontWeight.w600)),
            ),
          ),
        ),
      ),
    );
    final decade = _mode == _Mode.years;
    final yearBack = decade
        ? texts('ispa.datepicker.previous_decade', 'Previous decade')
        : texts('ispa.datepicker.previous_year', 'Previous year');
    final yearOn = decade ? texts('ispa.datepicker.next_decade', 'Next decade') : texts('ispa.datepicker.next_year', 'Next year');
    final back = rtl ? IspaIcons.chevronRight : IspaIcons.chevronLeft;
    final on = rtl ? IspaIcons.chevronLeft : IspaIcons.chevronRight;
    final back2 = rtl ? IspaIcons.chevronsRight : IspaIcons.chevronsLeft;
    final on2 = rtl ? IspaIcons.chevronsLeft : IspaIcons.chevronsRight;
    return LayoutBuilder(
      builder: (context, constraints) {
        // A narrow sheet or large text leaves no room for the year arrows beside the month arrows; the year button reaches any year.
        final jumps = _mode != _Mode.days || constraints.maxWidth >= IspaTheme.textScalerOf(context).scale(330);
        return Row(
          children: [
            if (jumps) arrow(back2, yearBack, () => _step(_mode == _Mode.days ? -12 : -1)),
            if (_mode == _Mode.days) arrow(back, texts('ispa.datepicker.previous_month', 'Previous month'), () => _step(-1)),
            Expanded(
              child: Wrap(
                alignment: WrapAlignment.center,
                children: [
                  if (_mode == _Mode.days)
                    title(monthNames(locale)[_view.month - 1], texts('ispa.datepicker.choose_month', 'Choose a month'), _Mode.months),
                  if (decade)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      child: Text('${_firstYear + 1} - ${_firstYear + 10}', style: theme.text(16, weight: FontWeight.w600)),
                    )
                  else
                    title('${_view.year}', texts('ispa.datepicker.choose_year', 'Choose a year'), _Mode.years),
                ],
              ),
            ),
            if (_mode == _Mode.days) arrow(on, texts('ispa.datepicker.next_month', 'Next month'), () => _step(1)),
            if (jumps) arrow(on2, yearOn, () => _step(_mode == _Mode.days ? 12 : 1)),
          ],
        );
      },
    );
  }

  Widget _days(BuildContext context) {
    final theme = IspaTheme.of(context);
    final locale = knownLocale(IspaTheme.localeOf(context));
    final weekStart = widget.weekStart ?? weekStartOf(locale);
    final days = monthGrid(_view.year, _view.month, weekStart);
    final full = DateFormat.yMMMMEEEEd(locale);
    final today = DateTime.now();
    final from = widget.rangeStart;
    final to = widget.rangeEnd;
    return LayoutBuilder(
      builder: (context, constraints) {
        final narrow = constraints.maxWidth / 7 < IspaTheme.textScalerOf(context).scale(36);
        final names = weekdayNames(locale, weekStart, narrow: narrow);
        return Column(
          children: [
            ExcludeSemantics(
              child: Row(
                children: [
                  for (final name in names)
                    Expanded(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 32),
                        child: Center(
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Text(
                              name,
                              style: theme.text(13, weight: FontWeight.w500, color: theme.colors.inkFaint),
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            for (var week = 0; week < 6; week++)
              Row(
                children: [
                  for (final day in days.sublist(week * 7, week * 7 + 7)) Expanded(child: _day(context, day, full, today, from, to)),
                ],
              ),
          ],
        );
      },
    );
  }

  Widget _day(BuildContext context, DateTime day, DateFormat full, DateTime today, DateTime? from, DateTime? to) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final picked = widget.selected != null && isSameDay(day, widget.selected!);
    final first = from != null && isSameDay(day, from);
    final last = to != null && isSameDay(day, to);
    final between = from != null && to != null && compareDay(day, from) >= 0 && compareDay(day, to) <= 0;
    final chosen = picked || first || last;
    final blocked = widget.blocked(day, day);
    final now = isSameDay(day, today);
    final outside = day.month != _view.month;
    final ink = chosen ? colors.onPrimary : (outside || blocked ? colors.inkFaint : colors.ink);
    return Semantics(
      key: ValueKey(dayKey(day)),
      container: true,
      button: true,
      enabled: !blocked,
      selected: chosen || between,
      label: now ? '${full.format(day)}, ${IspaTheme.textsOf(context)('ispa.datepicker.today', 'Today')}' : full.format(day),
      child: IspaPressable(
        enabled: !blocked,
        tapTarget: Size.zero,
        onPressed: () => widget.onPick(_pickedOf(day)),
        builder: (context, state) => ExcludeSemantics(
          child: SizedBox(
            height: math.max(48, IspaTheme.textScalerOf(context).scale(24)),
            child: Stack(
              alignment: Alignment.center,
              children: [
                if (between && !(first && last))
                  Positioned.fill(
                    top: 3,
                    bottom: 3,
                    child: FractionallySizedBox(
                      widthFactor: first || last ? 0.5 : 1,
                      alignment: first ? AlignmentDirectional.centerEnd : AlignmentDirectional.centerStart,
                      child: ColoredBox(color: colors.primarySoft),
                    ),
                  ),
                IspaFocusRing(
                  visible: state.focused,
                  radius: theme.radius,
                  gap: 0,
                  child: AnimatedContainer(
                    duration: IspaTheme.durationOf(context, (m) => m.fast),
                    constraints: const BoxConstraints(maxWidth: 44, maxHeight: 44),
                    width: double.infinity,
                    height: double.infinity,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: chosen ? colors.primary : (state.active ? colors.ink.withValues(alpha: 0.08) : null),
                      borderRadius: BorderRadius.circular(theme.radius),
                      border: now ? Border.all(color: colors.primary, width: 1.5) : null,
                    ),
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(
                        '${day.day}',
                        style: theme
                            .text(16, weight: chosen || now ? FontWeight.w600 : FontWeight.w400, color: ink, tabular: true)
                            .copyWith(decoration: blocked ? TextDecoration.lineThrough : null, decorationColor: ink),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  DateTime _pickedOf(DateTime day) {
    if (widget.picker != IspaPicker.week) return day;
    final weekStart = widget.weekStart ?? weekStartOf(knownLocale(IspaTheme.localeOf(context)));
    return addDays(day, -((day.weekday % 7 - weekStart + 7) % 7));
  }

  Widget _cells(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final locale = knownLocale(IspaTheme.localeOf(context));
    final picker = widget.picker;
    final years = _mode == _Mode.years;
    final quarters = !years && picker == IspaPicker.quarter;
    final selected = widget.selected;
    final names = monthNames(locale, short: true);
    final cells = [
      if (years)
        for (var i = 0; i < 12; i++) (label: '${_firstYear + i}', first: DateTime(_firstYear + i), months: 12, faint: i == 0 || i == 11)
      else if (quarters)
        for (var q = 0; q < 4; q++) (label: 'Q${q + 1}', first: DateTime(_view.year, q * 3 + 1), months: 3, faint: false)
      else
        for (var m = 0; m < 12; m++) (label: names[m], first: DateTime(_view.year, m + 1), months: 1, faint: false),
    ];
    final columns = quarters ? 2 : 3;
    Widget cell(({String label, DateTime first, int months, bool faint}) c) {
      // A month or a year on the way to a day is never blocked.
      final chooses = years ? picker == IspaPicker.year : picker == IspaPicker.month || picker == IspaPicker.quarter;
      final blocked = chooses && widget.blocked(c.first, DateTime(c.first.year, c.first.month + c.months, 0));
      final on =
          selected != null &&
          selected.year == c.first.year &&
          (years || (quarters ? quarterOf(selected) == quarterOf(c.first) : selected.month == c.first.month));
      final ink = on ? colors.onPrimary : (c.faint || blocked ? colors.inkFaint : colors.ink);
      return Semantics(
        container: true,
        button: true,
        enabled: !blocked,
        selected: on,
        label: c.label,
        child: IspaPressable(
          enabled: !blocked,
          onPressed: () {
            if (chooses) {
              widget.onPick(c.first);
              return;
            }
            setState(() {
              if (years) {
                _view = addYears(_view, c.first.year - _view.year);
                _mode = _Mode.months;
              } else {
                _view = addMonths(_view, c.first.month - _view.month);
                _mode = _Mode.days;
              }
            });
          },
          builder: (context, state) => ExcludeSemantics(
            child: IspaFocusRing(
              visible: state.focused,
              radius: theme.radius,
              gap: 0,
              child: Container(
                width: double.infinity,
                constraints: const BoxConstraints(minHeight: 56),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: on ? colors.primary : (state.active ? colors.ink.withValues(alpha: 0.08) : null),
                  borderRadius: BorderRadius.circular(theme.radius),
                ),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    c.label,
                    style: theme.text(16, weight: on ? FontWeight.w600 : FontWeight.w400, color: ink, tabular: true),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Column(
        spacing: 8,
        children: [
          for (var row = 0; row < cells.length; row += columns)
            Row(spacing: 8, children: [for (var i = row; i < row + columns; i++) Expanded(child: cell(cells[i]))]),
        ],
      ),
    );
  }
}

/// Which wheels a time has, and in which steps.
@immutable
class TimeSpec {
  const TimeSpec({required this.format, this.use12Hours = false, this.hourStep = 1, this.minuteStep = 1, this.secondStep = 1});

  /// The wheels come from its tokens: `HH:mm` has hours and minutes only. Text in [brackets] switches nothing on.
  final String format;
  final bool use12Hours;
  final int hourStep;
  final int minuteStep;
  final int secondStep;

  String get _tokens => format.replaceAll(RegExp(r'\[[^\]]*\]'), '');
  bool get _twelve => use12Hours || _tokens.contains(RegExp('[Aa]'));

  static List<int> _range(int count, int step, [int first = 0]) => [for (var i = 0; i < count; i += math.max(1, step)) first + i];

  // The last option that is not after the value.
  static int _indexOf(List<int> options, int value) => math.max(0, options.lastIndexWhere((o) => o <= value));

  /// The wheels for [time]: each with the options, the one that is chosen and the time that another choice gives.
  List<({String name, List<String> options, int index, ITime Function(int i) at})> _wheels(ITime time) {
    String two(int n) => '$n'.padLeft(2, '0');
    final twelve = _twelve;
    final pm = time.hour >= 12;
    final hours = twelve ? _range(12, hourStep, 1) : _range(24, hourStep);
    final minutes = _range(60, minuteStep);
    final seconds = _range(60, secondStep);
    return [
      if (_tokens.contains(RegExp('[Hh]')))
        (
          name: 'hour',
          options: [for (final h in hours) two(h)],
          index: _indexOf(hours, twelve ? (time.hour % 12 == 0 ? 12 : time.hour % 12) : time.hour),
          at: (i) => ITime(twelve ? hours[i] % 12 + (pm ? 12 : 0) : hours[i], time.minute, time.second),
        ),
      if (_tokens.contains('m'))
        (
          name: 'minute',
          options: [for (final m in minutes) two(m)],
          index: _indexOf(minutes, time.minute),
          at: (i) => ITime(time.hour, minutes[i], time.second),
        ),
      if (_tokens.contains('s'))
        (
          name: 'second',
          options: [for (final s in seconds) two(s)],
          index: _indexOf(seconds, time.second),
          at: (i) => ITime(time.hour, time.minute, seconds[i]),
        ),
      if (twelve)
        (name: 'period', options: ['AM', 'PM'], index: pm ? 1 : 0, at: (i) => ITime(time.hour % 12 + i * 12, time.minute, time.second)),
    ];
  }

  /// [time] as the wheels can show it: moved down to the steps, without what has no wheel.
  ITime snap(ITime time) {
    var out = const ITime(0, 0);
    // AM or PM first, so that the hour keeps its half of the day.
    if (_twelve && time.hour >= 12) out = const ITime(12, 0);
    for (final name in ['hour', 'minute', 'second']) {
      final from = _wheels(time).where((w) => w.name == name).firstOrNull;
      final to = _wheels(out).where((w) => w.name == name).firstOrNull;
      if (from != null && to != null) out = to.at(from.index);
    }
    return out;
  }
}

/// Wheels for the hour, the minute, the second and AM or PM, with a band over the chosen row.
class TimeWheels extends StatefulWidget {
  const TimeWheels({super.key, required this.spec, required this.value, required this.onChanged, this.rows = 5});

  final TimeSpec spec;
  final ITime value;
  final ValueChanged<ITime> onChanged;

  /// How many rows show; large text shows three.
  final int rows;

  @override
  State<TimeWheels> createState() => _TimeWheelsState();
}

class _TimeWheelsState extends State<TimeWheels> {
  // Two wheels can turn before the next build. Each changes its own part of this and leaves the part of the other.
  late ITime _latest = widget.value;

  @override
  void didUpdateWidget(TimeWheels old) {
    super.didUpdateWidget(old);
    _latest = widget.value;
  }

  void _turned(String name, int i) {
    _latest = widget.spec._wheels(_latest).firstWhere((wheel) => wheel.name == name).at(i);
    widget.onChanged(_latest);
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final scaler = IspaTheme.textScalerOf(context);
    final extent = math.max(44.0, scaler.scale(20) * 1.6);
    final wheels = widget.spec._wheels(widget.value);
    final labels = {
      'hour': texts('ispa.timepicker.hour', 'Hour'),
      'minute': texts('ispa.timepicker.minute', 'Minute'),
      'second': texts('ispa.timepicker.second', 'Second'),
      'period': texts('ispa.timepicker.period', 'AM or PM'),
    };
    // A clock reads from left to right in every language.
    return Directionality(
      textDirection: TextDirection.ltr,
      child: SizedBox(
        height: extent * (scaler.scale(1) > 1.4 ? math.min(widget.rows, 3) : widget.rows),
        child: Stack(
          children: [
            Center(
              child: Container(
                height: extent,
                width: double.infinity,
                decoration: BoxDecoration(color: theme.colors.primarySoft, borderRadius: BorderRadius.circular(theme.radius)),
              ),
            ),
            Row(
              children: [
                for (final wheel in wheels)
                  Expanded(
                    child: _Wheel(
                      key: ValueKey(wheel.name),
                      label: labels[wheel.name]!,
                      options: wheel.options,
                      index: wheel.index,
                      extent: extent,
                      onChanged: (i) => _turned(wheel.name, i),
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _Wheel extends StatefulWidget {
  const _Wheel({super.key, required this.label, required this.options, required this.index, required this.extent, required this.onChanged});

  final String label;
  final List<String> options;
  final int index;
  final double extent;
  final ValueChanged<int> onChanged;

  @override
  State<_Wheel> createState() => _WheelState();
}

class _WheelState extends State<_Wheel> {
  late final _scroll = FixedExtentScrollController(initialItem: widget.index);
  final _focus = FocusNode(debugLabel: 'TimeWheel');

  @override
  void didUpdateWidget(_Wheel old) {
    super.didUpdateWidget(old);
    // A value from outside (Now, the other end of a range) turns the wheel. A wheel under the finger is there already.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && _scroll.hasClients && _scroll.selectedItem != widget.index) _scroll.jumpToItem(widget.index);
    });
  }

  @override
  void dispose() {
    _scroll.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _choose(int i) {
    if (i < 0 || i >= widget.options.length || i == widget.index) return;
    HapticFeedback.selectionClick();
    widget.onChanged(i);
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final i = widget.index;
    final more = i < widget.options.length - 1;
    final less = i > 0;
    return Focus(
      focusNode: _focus,
      onKeyEvent: (node, event) {
        if (event is KeyUpEvent) return KeyEventResult.ignored;
        final to = switch (event.logicalKey) {
          LogicalKeyboardKey.arrowUp => i - 1,
          LogicalKeyboardKey.arrowDown => i + 1,
          LogicalKeyboardKey.home => 0,
          LogicalKeyboardKey.end => widget.options.length - 1,
          _ => null,
        };
        if (to == null) return KeyEventResult.ignored;
        _choose(to);
        return KeyEventResult.handled;
      },
      child: ListenableBuilder(
        listenable: _focus,
        builder: (context, child) => IspaFocusRing(
          visible: _focus.hasPrimaryFocus && FocusManager.instance.highlightMode == FocusHighlightMode.traditional,
          radius: theme.radius,
          gap: -2,
          child: child!,
        ),
        child: Semantics(
          container: true,
          label: widget.label,
          value: widget.options[i],
          increasedValue: more ? widget.options[i + 1] : null,
          decreasedValue: less ? widget.options[i - 1] : null,
          onIncrease: more ? () => _choose(i + 1) : null,
          onDecrease: less ? () => _choose(i - 1) : null,
          child: ExcludeSemantics(
            child: ListWheelScrollView.useDelegate(
              controller: _scroll,
              itemExtent: widget.extent,
              diameterRatio: 1.8,
              physics: const FixedExtentScrollPhysics(),
              onSelectedItemChanged: _choose,
              childDelegate: ListWheelChildBuilderDelegate(
                childCount: widget.options.length,
                builder: (context, at) => GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () {
                    final time = IspaTheme.durationOf(context, (m) => m.base);
                    time == Duration.zero
                        ? _scroll.jumpToItem(at)
                        : _scroll.animateToItem(at, duration: time, curve: theme.motion.standardCurve);
                  },
                  child: Center(
                    child: Text(
                      widget.options[at],
                      style: theme.text(
                        20,
                        weight: at == i ? FontWeight.w600 : FontWeight.w400,
                        color: at == i ? colors.primaryInk : colors.inkMuted,
                        tabular: true,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
