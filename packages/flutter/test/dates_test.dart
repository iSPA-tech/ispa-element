import 'package:ispa_element/src/components/i_date_picker.dart';
import 'package:ispa_element/src/components/i_range_picker.dart';
import 'package:ispa_element/src/components/i_time_picker.dart';
import 'package:ispa_element/src/components/i_time_range_picker.dart';
import 'package:ispa_element/src/foundation/calendar_panel.dart';

import 'harness.dart';

/// Keeps the value of a picker and remembers what it was given.
class _Holds<T> extends StatefulWidget {
  const _Holds(this.initial, this.changes, this.builder);

  final T initial;
  final List<T> changes;
  final Widget Function(T value, ValueChanged<T> onChanged) builder;

  @override
  State<_Holds<T>> createState() => _HoldsState<T>();
}

class _HoldsState<T> extends State<_Holds<T>> {
  late T _value = widget.initial;

  @override
  Widget build(BuildContext context) => widget.builder(_value, (value) {
    widget.changes.add(value);
    setState(() => _value = value);
  });
}

Future<void> _open(WidgetTester tester, Finder field) async {
  await tester.tap(field);
  await tester.pumpAndSettle();
}

Future<void> _tap(WidgetTester tester, Finder finder) async {
  await tester.ensureVisible(finder);
  await tester.pumpAndSettle();
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

/// The day cell of a date in the open calendar.
Finder _day(String key) => find.byKey(ValueKey(key));

/// The left edge of the column that starts the week.
String _firstWeekday(WidgetTester tester, List<String> names) =>
    names.reduce((a, b) => tester.getCenter(find.text(a)).dx < tester.getCenter(find.text(b)).dx ? a : b);

void main() {
  group('IDatePicker', () {
    testWidgets('chooses a day and closes; blocked days do nothing', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <DateTime?>[];
      await pumpIspa(
        tester,
        _Holds<DateTime?>(
          DateTime(2026, 12, 10),
          changes,
          (value, set) => IDatePicker(
            label: 'Delivery',
            value: value,
            onChanged: set,
            min: DateTime(2026, 12, 3),
            max: DateTime(2026, 12, 28),
            disabledDate: (d) => d.day == 15,
          ),
        ),
      );
      expect(find.text('12/10/2026'), findsOneWidget);
      await _open(tester, find.text('12/10/2026'));
      expect(
        tester.getSemantics(find.bySemanticsLabel('Thursday, December 10, 2026')),
        isSemantics(isButton: true, isEnabled: true, isSelected: true),
      );
      for (final blocked in ['2026-12-02', '2026-12-15', '2026-12-29']) {
        expect(tester.getSemantics(_day(blocked)), isSemantics(isEnabled: false), reason: blocked);
        await _tap(tester, _day(blocked));
      }
      expect(changes, isEmpty);
      await _tap(tester, _day('2026-12-18'));
      expect(changes, [DateTime(2026, 12, 18)]);
      expect(find.text('Delivery'), findsNothing, reason: 'the sheet is closed');
      expect(find.text('12/18/2026'), findsOneWidget);
      await _tap(tester, find.bySemanticsLabel('Clear'));
      expect(changes.last, isNull);
      expect(find.text('Select date'), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('changes month by button and by swipe, and jumps through years and months', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <DateTime?>[];
      await pumpIspa(tester, _Holds<DateTime?>(DateTime(2026, 1, 31), changes, (v, set) => IDatePicker(value: v, onChanged: set)));
      await _open(tester, find.text('1/31/2026'));
      await _tap(tester, find.bySemanticsLabel('Next month'));
      expect(find.text('February'), findsOneWidget);
      await tester.fling(_day('2026-02-11'), const Offset(-200, 0), 1000);
      await tester.pumpAndSettle();
      expect(find.text('March'), findsOneWidget);
      await tester.fling(_day('2026-03-11'), const Offset(200, 0), 1000);
      await tester.pumpAndSettle();
      expect(find.text('February'), findsOneWidget);
      await _tap(tester, find.bySemanticsLabel(RegExp('^Choose a year')));
      await _tap(tester, find.text('2028'));
      await _tap(tester, find.text('Feb'));
      expect(changes, isEmpty, reason: 'a month and a year on the way to a day choose nothing');
      await _tap(tester, _day('2028-02-29'));
      expect(changes, [DateTime(2028, 2, 29)]);
      semantics.dispose();
    });

    testWidgets('starts the week by the locale and writes the date its way', (tester) async {
      Widget field() => IDatePicker(value: DateTime(2026, 12, 10), onChanged: (_) {});
      await pumpIspa(tester, field());
      await _open(tester, find.text('12/10/2026'));
      expect(_firstWeekday(tester, ['Sun', 'Mon']), 'Sun');
      await tester.pumpWidget(const SizedBox());
      await pumpIspa(tester, field(), locale: const Locale('vi', 'VN'));
      await _open(tester, find.text('10/12/2026'));
      expect(_firstWeekday(tester, ['CN', 'Thứ 2']), 'Thứ 2');
    });

    testWidgets('a month picker gives the first day of the month', (tester) async {
      final changes = <DateTime?>[];
      await pumpIspa(
        tester,
        _Holds<DateTime?>(
          DateTime(2026, 12, 1),
          changes,
          (v, set) => IDatePicker(picker: IspaPicker.month, value: v, onChanged: set, min: DateTime(2026, 3, 15)),
        ),
      );
      await _open(tester, find.text('Dec 2026'));
      await _tap(tester, find.text('Feb'));
      expect(changes, isEmpty);
      await _tap(tester, find.text('Mar'));
      expect(changes, [DateTime(2026, 3, 1)]);
    });

    testWidgets('a week picker gives the first day of the week', (tester) async {
      final changes = <DateTime?>[];
      await pumpIspa(
        tester,
        _Holds<DateTime?>(DateTime(2026, 12, 6), changes, (v, set) => IDatePicker(picker: IspaPicker.week, value: v, onChanged: set)),
      );
      await _open(tester, find.text('2026-W49'));
      await _tap(tester, _day('2026-12-17'));
      expect(changes, [DateTime(2026, 12, 13)]);
    });

    testWidgets('with a time it waits for OK', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <DateTime?>[];
      final ok = <DateTime>[];
      await pumpIspa(
        tester,
        _Holds<DateTime?>(
          DateTime(2026, 12, 10, 9, 30),
          changes,
          (v, set) => IDatePicker(showTime: true, format: 'DD/MM/YYYY HH:mm', timeFormat: 'HH:mm', value: v, onChanged: set, onOk: ok.add),
        ),
      );
      await _open(tester, find.text('10/12/2026 09:30'));
      expect(find.bySemanticsLabel('Second'), findsNothing);
      await _tap(tester, _day('2026-12-11'));
      expect(changes, isEmpty);
      await _tap(tester, find.text('OK'));
      expect(changes, [DateTime(2026, 12, 11, 9, 30)]);
      expect(ok, changes);
      semantics.dispose();
    });

    testWidgets('Today and a preset choose at once', (tester) async {
      final changes = <DateTime?>[];
      await pumpIspa(
        tester,
        _Holds<DateTime?>(
          null,
          changes,
          (v, set) => IDatePicker(value: v, onChanged: set, presets: [(label: 'Opening day', value: DateTime(2026, 3, 2))]),
        ),
      );
      await _open(tester, find.text('Select date'));
      await _tap(tester, find.text('Today'));
      final now = DateTime.now();
      expect(changes, [DateTime(now.year, now.month, now.day)]);
      await _open(tester, find.byType(IDatePicker));
      await _tap(tester, find.text('Opening day'));
      expect(changes.last, DateTime(2026, 3, 2));
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _Stacked(
          children: [
            IDatePicker(label: 'Empty', value: null, onChanged: (_) {}),
            IDatePicker(label: 'Filled', value: DateTime(2026, 12, 10), onChanged: (_) {}, size: IspaSize.xs, status: IspaStatus.error),
            IDatePicker(label: 'Off', value: DateTime(2026, 12, 10), onChanged: null, size: IspaSize.lg),
          ],
        ),
      );
    });

    testWidgets('the open calendar is readable, and fits large text on a small phone', (tester) async {
      final semantics = tester.ensureSemantics();
      Widget field() => IDatePicker(
        value: DateTime(2026, 9, 10),
        onChanged: (_) {},
        showTime: true,
        min: DateTime(2026, 9, 3),
        presets: [(label: 'Opening day', value: DateTime(2026, 3, 2))],
      );
      for (final dark in [false, true]) {
        await pumpIspa(tester, field(), dark: dark, reducedMotion: true);
        await _open(tester, find.byType(IDatePicker));
        await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
        await expectLater(tester, meetsGuideline(textContrastGuideline));
        await tester.pumpWidget(const SizedBox());
      }
      await pumpIspa(tester, field(), textScale: 2, size: const Size(320, 640), reducedMotion: true);
      await _open(tester, find.byType(IDatePicker));
      expect(tester.takeException(), isNull);
      semantics.dispose();
    });
  });

  group('ITimePicker', () {
    testWidgets('wheels step, snap and wait for OK', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <ITime?>[];
      await pumpIspa(
        tester,
        _Holds<ITime?>(const ITime(9, 37), changes, (v, set) => ITimePicker(format: 'HH:mm', minuteStep: 15, value: v, onChanged: set)),
      );
      await _open(tester, find.text('09:37'));
      final minute = find.semantics.byLabel('Minute');
      expect(minute, findsOne);
      expect(tester.semantics.find(find.bySemanticsLabel('Minute')), isSemantics(value: '30', increasedValue: '45', decreasedValue: '15'));
      expect(find.bySemanticsLabel('Second'), findsNothing);
      tester.semantics.increase(minute);
      await tester.pumpAndSettle();
      // A finger turns the hour on by two rows of 44.
      await tester.drag(find.text('10'), const Offset(0, -100));
      await tester.pumpAndSettle();
      expect(changes, isEmpty);
      await _tap(tester, find.text('OK'));
      expect(changes, [const ITime(11, 45)]);
      semantics.dispose();
    });

    testWidgets('a 12 hour clock keeps the half of the day', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <ITime?>[];
      await pumpIspa(
        tester,
        _Holds<ITime?>(const ITime(15, 5), changes, (v, set) => ITimePicker(format: 'h:mm A', value: v, onChanged: set)),
      );
      await _open(tester, find.text('3:05 PM'));
      tester.semantics.increase(find.semantics.byLabel('Hour'));
      await tester.pumpAndSettle();
      await _tap(tester, find.text('OK'));
      expect(changes, [const ITime(16, 5)]);
      await _open(tester, find.text('4:05 PM'));
      tester.semantics.decrease(find.semantics.byLabel('AM or PM'));
      await tester.pumpAndSettle();
      await _tap(tester, find.text('OK'));
      expect(changes.last, const ITime(4, 5));
      semantics.dispose();
    });

    testWidgets('without a value nothing is set until OK; closing keeps it', (tester) async {
      final changes = <ITime?>[];
      await pumpIspa(tester, _Holds<ITime?>(null, changes, (v, set) => ITimePicker(value: v, onChanged: set)));
      await _open(tester, find.text('Select time'));
      await _tap(tester, find.text('Now'));
      await tester.tapAt(const Offset(10, 10));
      await tester.pumpAndSettle();
      expect(changes, isEmpty);
      await _open(tester, find.text('Select time'));
      await _tap(tester, find.text('OK'));
      expect(changes.single, isNotNull);
    });

    testWidgets('accessible, closed and open', (tester) async {
      await expectAccessible(
        tester,
        () => _Stacked(
          children: [
            ITimePicker(label: 'Empty', value: null, onChanged: (_) {}, size: IspaSize.sm),
            ITimePicker(label: 'Off', value: const ITime(8, 0), onChanged: null),
          ],
        ),
      );
      final semantics = tester.ensureSemantics();
      Widget field() => ITimePicker(value: const ITime(14, 30), use12Hours: true, onChanged: (_) {});
      for (final dark in [false, true]) {
        await pumpIspa(tester, field(), dark: dark, reducedMotion: true);
        await _open(tester, find.byType(ITimePicker));
        await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
        await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        await tester.pumpWidget(const SizedBox());
      }
      await pumpIspa(tester, field(), textScale: 2, size: const Size(320, 640), reducedMotion: true);
      await _open(tester, find.byType(ITimePicker));
      expect(tester.takeException(), isNull);
      semantics.dispose();
    });
  });

  group('TimeWheels', () {
    testWidgets('two wheels that turn before the next frame both keep their place', (tester) async {
      var time = const ITime(7, 30);
      await pumpIspa(
        tester,
        StatefulBuilder(
          builder: (context, setState) => TimeWheels(
            spec: const TimeSpec(format: 'HH:mm'),
            value: time,
            onChanged: (value) => setState(() => time = value),
          ),
        ),
      );
      final wheels = find.byType(ListWheelScrollView);
      final hour = await tester.startGesture(tester.getCenter(wheels.first));
      final minute = await tester.startGesture(tester.getCenter(wheels.last));
      for (var i = 0; i < 5; i++) {
        await hour.moveBy(const Offset(0, -20));
        await minute.moveBy(const Offset(0, -20));
      }
      await tester.pump();
      final both = time;
      expect(both.hour, greaterThan(7));
      expect(both.minute, greaterThan(30));
      await hour.up();
      await minute.up();
      await tester.pumpAndSettle();
      expect((time.hour, time.minute), (both.hour, both.minute));
    });
  });

  group('IRangePicker', () {
    testWidgets('two taps make a range, swapped when the second is earlier, and OK gives it', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <IDateRange?>[];
      await pumpIspa(
        tester,
        _Holds<IDateRange?>(
          IDateRange(DateTime(2026, 12, 1), DateTime(2026, 12, 3)),
          changes,
          (v, set) => IRangePicker(value: v, onChanged: set),
        ),
      );
      await _open(tester, find.byType(IRangePicker));
      expect(tester.getSemantics(_day('2026-12-02')), isSemantics(isSelected: true));
      await _tap(tester, _day('2026-12-20'));
      await _tap(tester, find.text('OK'));
      expect(changes, isEmpty, reason: 'OK waits for the end');
      await _tap(tester, _day('2026-12-14'));
      expect(tester.getSemantics(_day('2026-12-17')), isSemantics(isSelected: true));
      expect(tester.getSemantics(_day('2026-12-02')), isSemantics(isSelected: false));
      expect(changes, isEmpty);
      await _tap(tester, find.text('OK'));
      expect(changes, [IDateRange(DateTime(2026, 12, 14), DateTime(2026, 12, 20))]);
      expect(find.text('12/14/2026'), findsOneWidget);
      expect(find.text('12/20/2026'), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('a preset gives its range, a disabled start stays', (tester) async {
      final changes = <IDateRange?>[];
      final week = IDateRange(DateTime(2026, 12, 7), DateTime(2026, 12, 13));
      await pumpIspa(
        tester,
        _Holds<IDateRange?>(
          null,
          changes,
          (v, set) => IRangePicker(value: v, onChanged: set, presets: [(label: 'Sale week', value: week)]),
        ),
      );
      await _open(tester, find.byType(IRangePicker));
      await _tap(tester, find.text('Sale week'));
      expect(changes, [week]);

      await tester.pumpWidget(const SizedBox());
      changes.clear();
      await pumpIspa(tester, _Holds<IDateRange?>(week, changes, (v, set) => IRangePicker(value: v, onChanged: set, disabledStart: true)));
      await _open(tester, find.byType(IRangePicker));
      await _tap(tester, _day('2026-12-03'));
      await _tap(tester, _day('2026-12-19'));
      await _tap(tester, _day('2026-12-24'));
      await _tap(tester, find.text('OK'));
      expect(changes, [IDateRange(DateTime(2026, 12, 7), DateTime(2026, 12, 24))]);
    });

    testWidgets('accessible, closed and open', (tester) async {
      final range = IDateRange(DateTime(2026, 9, 7), DateTime(2026, 9, 21));
      await expectAccessible(
        tester,
        () => _Stacked(
          children: [
            IRangePicker(label: 'Empty', value: null, onChanged: (_) {}),
            IRangePicker(label: 'Filled', value: range, onChanged: (_) {}, status: IspaStatus.warning),
            IRangePicker(label: 'Off', value: range, onChanged: null, size: IspaSize.md),
          ],
        ),
      );
      final semantics = tester.ensureSemantics();
      Widget field() => IRangePicker(value: range, showTime: true, onChanged: (_) {});
      for (final dark in [false, true]) {
        await pumpIspa(tester, field(), dark: dark, reducedMotion: true);
        await _open(tester, find.byType(IRangePicker));
        await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
        await expectLater(tester, meetsGuideline(textContrastGuideline));
        await tester.pumpWidget(const SizedBox());
      }
      await pumpIspa(tester, field(), textScale: 2, size: const Size(320, 640), reducedMotion: true);
      await _open(tester, find.byType(IRangePicker));
      expect(tester.takeException(), isNull);
      semantics.dispose();
    });
  });

  group('ITimeRangePicker', () {
    testWidgets('OK takes the start, then the end, and swaps them when the end is earlier', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <ITimeRange?>[];
      await pumpIspa(
        tester,
        _Holds<ITimeRange?>(
          const ITimeRange(ITime(9, 0), ITime(17, 0)),
          changes,
          (v, set) => ITimeRangePicker(format: 'HH:mm', value: v, onChanged: set),
        ),
      );
      await _open(tester, find.byType(ITimeRangePicker));
      await _tap(tester, find.text('OK'));
      expect(changes, isEmpty);
      expect(tester.getSemantics(find.bySemanticsLabel('End time')), isSemantics(isSelected: true));
      for (var i = 0; i < 9; i++) {
        tester.semantics.decrease(find.semantics.byLabel('Hour'));
        await tester.pumpAndSettle();
      }
      await _tap(tester, find.text('OK'));
      expect(changes, [const ITimeRange(ITime(8, 0), ITime(9, 0))]);
      semantics.dispose();
    });

    testWidgets('accessible, closed and open', (tester) async {
      const range = ITimeRange(ITime(9, 0), ITime(17, 30));
      await expectAccessible(
        tester,
        () => _Stacked(
          children: [
            ITimeRangePicker(label: 'Empty', value: null, onChanged: (_) {}),
            ITimeRangePicker(label: 'Off', value: range, onChanged: null),
          ],
        ),
      );
      final semantics = tester.ensureSemantics();
      Widget field() => ITimeRangePicker(value: range, onChanged: (_) {});
      for (final dark in [false, true]) {
        await pumpIspa(tester, field(), dark: dark, reducedMotion: true);
        await _open(tester, find.byType(ITimeRangePicker));
        await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
        await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        await tester.pumpWidget(const SizedBox());
      }
      await pumpIspa(tester, field(), textScale: 2, size: const Size(320, 640), reducedMotion: true);
      await _open(tester, find.byType(ITimeRangePicker));
      expect(tester.takeException(), isNull);
      semantics.dispose();
    });
  });

  group('a picker without a field', () {
    /// Opens what [pick] opens from a plain button and keeps its answers.
    Future<List<Object?>> opener(WidgetTester tester, Future<Object?> Function(BuildContext context) pick) async {
      final answers = <Object?>[];
      await pumpIspa(
        tester,
        Builder(
          builder: (context) => GestureDetector(onTap: () async => answers.add(await pick(context)), child: const Text('open')),
        ),
      );
      await _open(tester, find.text('open'));
      return answers;
    }

    testWidgets('gives the chosen day; days outside min and max do nothing', (tester) async {
      final answers = await opener(
        tester,
        (context) => showIspaDatePicker(
          context,
          title: 'First day',
          value: DateTime(2026, 12, 10),
          min: DateTime(2026, 12, 5),
          max: DateTime(2026, 12, 20),
          disabledDate: (day) => day.day == 12,
        ),
      );
      expect(find.text('First day'), findsOneWidget);
      for (final blocked in ['2026-12-04', '2026-12-12', '2026-12-21']) {
        await _tap(tester, _day(blocked));
      }
      expect(answers, isEmpty);
      await _tap(tester, _day('2026-12-15'));
      expect(answers, [DateTime(2026, 12, 15)]);
      expect(find.text('First day'), findsNothing);
    });

    testWidgets('gives null when the sheet is closed', (tester) async {
      final answers = await opener(tester, (context) => showIspaDatePicker(context, value: DateTime(2026, 12, 10)));
      expect(find.text('Select date'), findsOneWidget);
      await _tap(tester, find.bySemanticsLabel('Close').last);
      expect(answers, [null]);
    });

    testWidgets('gives a day with its time after OK', (tester) async {
      final answers = await opener(
        tester,
        (context) => showIspaDatePicker(context, value: DateTime(2026, 12, 10, 9, 30), showTime: true, timeFormat: 'HH:mm'),
      );
      await _tap(tester, _day('2026-12-11'));
      expect(answers, isEmpty);
      await _tap(tester, find.text('OK'));
      expect(answers, [DateTime(2026, 12, 11, 9, 30)]);
    });

    testWidgets('gives the time after OK, and null when it is closed', (tester) async {
      Future<Object?> pick(BuildContext context) =>
          showIspaTimePicker(context, value: const ITime(6, 15), title: 'Remind at', format: 'HH:mm');
      var answers = await opener(tester, pick);
      expect(find.text('Remind at'), findsOneWidget);
      await _tap(tester, find.text('OK'));
      expect(answers, [const ITime(6, 15)]);

      answers = await opener(tester, pick);
      await _tap(tester, find.bySemanticsLabel('Close').last);
      expect(answers, [null]);
    });
  });
}

/// Fields under each other, as in a form.
class _Stacked extends StatelessWidget {
  const _Stacked({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Column(spacing: 12, children: children);
}
