import 'dart:async';

import 'package:flutter/services.dart';
import 'package:ispa_element/src/components/i_button.dart';
import 'package:ispa_element/src/components/i_date_picker.dart';
import 'package:ispa_element/src/components/i_editable_text.dart';
import 'package:ispa_element/src/components/i_input_number.dart';
import 'package:ispa_element/src/components/i_modal.dart';
import 'package:ispa_element/src/components/i_popconfirm.dart';
import 'package:ispa_element/src/components/i_range_picker.dart';
import 'package:ispa_element/src/components/i_time_picker.dart';
import 'package:ispa_element/src/components/i_time_range_picker.dart';

import 'harness.dart';

// What a person does faster than the screen: a second tap while a sheet moves out, OK while a wheel turns, an answer that comes after the person
// has gone on.

/// Holds the value as an app does.
class _Held<T> extends StatefulWidget {
  const _Held(this.initial, this.changes, this.builder);

  final T initial;
  final List<T> changes;
  final Widget Function(T value, ValueChanged<T> onChanged) builder;

  @override
  State<_Held<T>> createState() => _HeldState<T>();
}

class _HeldState<T> extends State<_Held<T>> {
  late T value = widget.initial;

  @override
  Widget build(BuildContext context) => widget.builder(value, (next) {
    widget.changes.add(next);
    setState(() => value = next);
  });
}

String _shown(WidgetTester tester) => tester.widget<EditableText>(find.byType(EditableText)).controller.text;

Future<void> _tap(WidgetTester tester, Finder finder) async {
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

/// Throws the wheel of the hour and gives the hour in the band while it still turns.
Future<int> _throwHour(WidgetTester tester) async {
  final wheel = find.byType(ListWheelScrollView).first;
  // Towards the far end: near 23 it would stand at once, and Now leaves the wheel at the hour of the clock.
  final late = (tester.widget<ListWheelScrollView>(wheel).controller! as FixedExtentScrollController).selectedItem > 12;
  await tester.fling(wheel, Offset(0, late ? 60 : -60), 1200);
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 60));
  final controller = tester.widget<ListWheelScrollView>(wheel).controller! as FixedExtentScrollController;
  expect(controller.position.isScrollingNotifier.value, isTrue, reason: 'it still turns');
  return controller.selectedItem;
}

void main() {
  group('IInputNumber', () {
    Widget page(List<num?> changes, List<num?> saved, {num? max, int? precision, num? first = 2}) => _Held<num?>(
      first,
      changes,
      (value, set) => Column(
        children: [
          IInputNumber(label: 'Amount', value: value, onChanged: set, max: max ?? double.infinity, precision: precision),
          IButton(onPressed: () => saved.add(value), child: const Text('Save')),
        ],
      ),
    );

    testWidgets('reads the comma of a Vietnamese keypad', (tester) async {
      for (final (text, expected) in [('12,5', 12.5), (',5', 0.5), ('12,', 12), ('1.5', 1.5)]) {
        final changes = <num?>[];
        final saved = <num?>[];
        await pumpIspa(tester, KeyedSubtree(key: ValueKey(text), child: page(changes, saved)));
        await tester.enterText(find.byType(EditableText), text);
        await tester.pump();
        expect(changes, [expected]);
        expect(_shown(tester), text, reason: 'the text stays as typed');
        await _tap(tester, find.text('Save'));
        expect(saved, [expected]);
        expect(num.parse(_shown(tester)), expected);
      }
    });

    testWidgets('does not guess a text with two marks', (tester) async {
      final changes = <num?>[];
      final saved = <num?>[];
      await pumpIspa(tester, page(changes, saved));
      await tester.enterText(find.byType(EditableText), '1.234,5');
      await _tap(tester, find.text('Save'));
      expect(changes, isEmpty);
      expect(saved, [2]);
      expect(_shown(tester), '2');
    });

    testWidgets('a tap on a button saves what the field shows', (tester) async {
      // The field is left when the finger comes down, and the button acts when it goes up.
      final changes = <num?>[];
      final saved = <num?>[];
      await pumpIspa(tester, page(changes, saved, max: 10));
      await tester.enterText(find.byType(EditableText), '99');
      final finger = await press(tester, find.text('Save'));
      expect(changes, [10]);
      await finger.up();
      await tester.pumpAndSettle();
      expect(saved, [10]);
      expect(_shown(tester), '10');
    });

    testWidgets('says nothing when its screen goes in the middle of a number', (tester) async {
      final changes = <num?>[];
      await pumpIspa(tester, page(changes, [], max: 10));
      await tester.enterText(find.byType(EditableText), '99');
      await tester.pumpWidget(const SizedBox());
      expect(changes, isEmpty);
      expect(tester.takeException(), isNull);
    });
  });

  group('IPopconfirm', () {
    Widget ask(FutureOr<void> Function() onConfirm, {bool danger = false, VoidCallback? onCancel}) => IPopconfirm(
      title: 'Remove it?',
      danger: danger,
      onConfirm: onConfirm,
      onCancel: onCancel,
      builder: (context, open) => IButton(onPressed: open, child: const Text('Open')),
    );

    testWidgets('runs OK once, also when it is tapped again while the sheet moves out', (tester) async {
      var runs = 0;
      await pumpIspa(tester, ask(() => runs++));
      await _tap(tester, find.text('Open'));
      await tester.tap(find.text('OK'));
      await tester.pump(const Duration(milliseconds: 20));
      await tester.tap(find.text('OK'), warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(runs, 1);
    });

    testWidgets('stays open to try again when the work fails, and closes once', (tester) async {
      var runs = 0;
      await pumpIspa(tester, ask(() async => runs++ == 0 ? throw StateError('offline') : null));
      await _tap(tester, find.text('Open'));
      await _tap(tester, find.text('OK'));
      expect(find.text('Remove it?'), findsOneWidget);
      expect(tester.widget<IButton>(find.widgetWithText(IButton, 'OK')).loading, isFalse);
      await _tap(tester, find.text('OK'));
      expect(find.text('Remove it?'), findsNothing);
      expect(find.text('Open'), findsOneWidget);
      expect(runs, 2);
    });

    testWidgets('a dialog on top does not leave it busy', (tester) async {
      for (final fails in [false, true]) {
        final work = Completer<void>();
        await pumpIspa(tester, KeyedSubtree(key: ValueKey(fails), child: ask(() => work.future)));
        await _tap(tester, find.text('Open'));
        await tester.tap(find.text('OK'));
        await tester.pump();
        unawaited(IModal.show<void>(tester.element(find.text('Remove it?')), title: 'On top', okText: 'Fine'));
        await tester.pump();
        await tester.pump(const Duration(seconds: 1));
        fails ? work.completeError(StateError('offline')) : work.complete();
        await tester.pump();
        await tester.pump(const Duration(seconds: 1));
        expect(find.text('On top'), findsOneWidget);
        await tester.tap(find.text('Fine'));
        await tester.pump();
        await tester.pump(const Duration(seconds: 1));
        expect(find.text('Remove it?'), fails ? findsOneWidget : findsNothing);
        if (fails) {
          expect(tester.widget<IButton>(find.widgetWithText(IButton, 'OK')).loading, isFalse);
          await _tap(tester, find.text('Cancel'));
        }
      }
    });

    testWidgets('an old answer does not touch a question that was opened again', (tester) async {
      for (final fails in [false, true]) {
        final works = [Completer<void>(), Completer<void>()];
        var at = 0;
        await pumpIspa(tester, KeyedSubtree(key: ValueKey(fails), child: ask(() => works[at++].future)));
        await _tap(tester, find.text('Open'));
        await tester.tap(find.text('OK'));
        await tester.pump();
        await tester.tapAt(const Offset(10, 60));
        await tester.pumpAndSettle();
        expect(find.text('Remove it?'), findsNothing);
        await _tap(tester, find.text('Open'));
        await tester.tap(find.text('OK'));
        await tester.pump();
        fails ? works[0].completeError(StateError('offline')) : works[0].complete();
        await tester.pump(const Duration(seconds: 1));
        expect(tester.widget<IButton>(find.widgetWithText(IButton, 'OK')).loading, isTrue);
        works[1].complete();
        await tester.pumpAndSettle();
        expect(find.text('Remove it?'), findsNothing);
      }
    });

    testWidgets('says nothing more after its screen is gone', (tester) async {
      final work = Completer<void>();
      await pumpIspa(tester, ask(() => work.future));
      await _tap(tester, find.text('Open'));
      await tester.tap(find.text('OK'));
      await tester.pump();
      await tester.pumpWidget(const SizedBox());
      work.completeError(StateError('offline'));
      await tester.pump();
      expect(tester.takeException(), isNull);
    });

    testWidgets('Enter confirms a plain question and cancels a destructive one, also after a failure', (tester) async {
      for (final danger in [false, true]) {
        var runs = 0;
        var cancels = 0;
        await pumpIspa(
          tester,
          KeyedSubtree(
            key: ValueKey(danger),
            child: ask(() async => runs++ == 0 ? throw StateError('offline') : null, danger: danger, onCancel: () => cancels++),
          ),
        );
        await _tap(tester, find.text('Open'));
        await _tap(tester, find.text('OK'));
        expect(runs, 1);
        await tester.sendKeyEvent(LogicalKeyboardKey.enter);
        await tester.pumpAndSettle();
        expect((runs, cancels), danger ? (1, 1) : (2, 0));
        expect(find.text('Remove it?'), findsNothing);
        await _tap(tester, find.text('Open'));
        await tester.sendKeyEvent(LogicalKeyboardKey.enter);
        await tester.pumpAndSettle();
        expect((runs, cancels), danger ? (1, 2) : (3, 0));
      }
    });
  });

  group('IModal', () {
    testWidgets('cannot be cancelled while OK works, and can again when it failed', (tester) async {
      var work = Completer<void>();
      var cancels = 0;
      Object? answer = 'waits';
      await pumpIspa(
        tester,
        Builder(
          builder: (context) => IButton(
            onPressed: () => IModal.show<bool>(
              context,
              title: 'Rename',
              onOk: () => work.future,
              onCancel: () => cancels++,
            ).then((value) => answer = value),
            child: const Text('Open'),
          ),
        ),
      );
      Future<void> tryToLeave() async {
        await tester.tap(find.text('Cancel'), warnIfMissed: false);
        await tester.tap(find.byWidgetPredicate((widget) => widget is IspaIconButton), warnIfMissed: false);
        await tester.tapAt(const Offset(10, 60));
        await tester.binding.handlePopRoute();
        await tester.pump(const Duration(seconds: 1));
      }

      await _tap(tester, find.text('Open'));
      await tester.tap(find.text('OK'));
      await tester.pump();
      await tryToLeave();
      expect(find.text('Rename'), findsOneWidget);
      expect((cancels, answer), (0, 'waits'));
      work.completeError(StateError('offline'));
      await tester.pumpAndSettle();
      work = Completer<void>();
      await tester.tap(find.text('OK'));
      await tester.pump();
      work.complete();
      await tester.pumpAndSettle();
      expect((cancels, answer), (0, true));
      work = Completer<void>();
      await _tap(tester, find.text('Open'));
      await tester.tap(find.text('OK'));
      await tester.pump();
      work.completeError(StateError('offline'));
      await tester.pumpAndSettle();
      await _tap(tester, find.text('Cancel'));
      expect((cancels, answer), (1, null));
    });

    testWidgets('the page can close it while OK works', (tester) async {
      final work = Completer<void>();
      await pumpIspa(
        tester,
        Builder(
          builder: (context) => IButton(
            onPressed: () => IModal.show<bool>(context, title: 'Rename', onOk: () => work.future),
            child: const Text('Open'),
          ),
        ),
      );
      await _tap(tester, find.text('Open'));
      await tester.tap(find.text('OK'));
      await tester.pump();
      Navigator.of(tester.element(find.text('Rename'))).pop();
      await tester.pumpAndSettle();
      expect(find.text('Rename'), findsNothing);
      work.complete();
      await tester.pumpAndSettle();
      expect(find.text('Open'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });

  group('a wheel that still turns', () {
    testWidgets('OK takes the row in the band', (tester) async {
      final changes = <ITime?>[];
      await pumpIspa(
        tester,
        _Held<ITime?>(const ITime(9, 0), changes, (value, set) => ITimePicker(value: value, format: 'HH:mm', onChanged: set)),
      );
      await _tap(tester, find.byType(ITimePicker));
      final hour = await _throwHour(tester);
      await _tap(tester, find.text('OK'));
      expect(hour, greaterThan(9));
      expect(changes, [ITime(hour, 0)]);
    });

    for (final name in ['OK', 'End time']) {
      testWidgets('a time range: the start keeps its own turn when $name is tapped', (tester) async {
        final changes = <ITimeRange?>[];
        await pumpIspa(
          tester,
          _Held<ITimeRange?>(
            const ITimeRange(ITime(9, 0), ITime(17, 0)),
            changes,
            (value, set) => ITimeRangePicker(value: value, format: 'HH:mm', onChanged: set),
          ),
        );
        await _tap(tester, find.byType(ITimeRangePicker));
        final hour = await _throwHour(tester);
        await tester.tap(find.text(name));
        await tester.pump();
        await tester.pumpAndSettle();
        expect(find.text('$hour:00'), findsOneWidget, reason: 'the tab of the start');
        await _tap(tester, find.text('OK'));
        expect(changes, [ITimeRange(ITime(hour, 0), const ITime(17, 0))], reason: 'one OK is enough: the end was chosen');
      });
    }

    testWidgets('a range with times: the start keeps its own turn when the end is tapped', (tester) async {
      final changes = <IDateRange?>[];
      await pumpIspa(
        tester,
        _Held<IDateRange?>(
          IDateRange(DateTime(2026, 12, 1, 9), DateTime(2026, 12, 3, 17)),
          changes,
          (value, set) => IRangePicker(value: value, showTime: true, timeFormat: 'HH:mm', onChanged: set),
        ),
        size: const Size(390, 1200),
      );
      await _tap(tester, find.byType(IRangePicker));
      final hour = await _throwHour(tester);
      await tester.tap(find.text('End date'));
      await tester.pump();
      await tester.pumpAndSettle();
      await _tap(tester, find.text('OK'));
      expect(changes, [IDateRange(DateTime(2026, 12, 1, hour), DateTime(2026, 12, 3, 17))]);
    });

    testWidgets('Now ends the turn', (tester) async {
      final changes = <DateTime?>[];
      await pumpIspa(
        tester,
        _Held<DateTime?>(
          DateTime(2026, 12, 1, 1),
          changes,
          (value, set) => IDatePicker(value: value, showTime: true, timeFormat: 'HH:mm', onChanged: set),
        ),
        size: const Size(390, 1200),
      );
      for (final ms in [0, 16, 50, 90]) {
        await _tap(tester, find.byType(IDatePicker));
        await _throwHour(tester);
        await tester.pump(Duration(milliseconds: ms));
        await _tap(tester, find.text('Now'));
        await _tap(tester, find.text('OK'));
        expect(DateTime.now().difference(changes.last!).inMinutes, lessThan(2));
      }
      final times = <ITime?>[];
      await pumpIspa(
        tester,
        _Held<ITime?>(const ITime(1, 0), times, (value, set) => ITimePicker(value: value, format: 'HH:mm', onChanged: set)),
      );
      for (final ms in [0, 16, 50, 90]) {
        await _tap(tester, find.byType(ITimePicker));
        await _throwHour(tester);
        await tester.pump(Duration(milliseconds: ms));
        await _tap(tester, find.text('Now'));
        await _tap(tester, find.text('OK'));
        final now = DateTime.now();
        expect((now.hour * 60 + now.minute - times.last!.hour * 60 - times.last!.minute) % 1440, lessThan(2));
      }
    });
  });

  group('Now', () {
    testWidgets('leaves wheels that still answer, also when it changes nothing', (tester) async {
      final times = <ITime?>[];
      await pumpIspa(tester, _Held<ITime?>(null, times, (value, set) => ITimePicker(value: value, format: 'HH:mm', onChanged: set)));
      await _tap(tester, find.byType(ITimePicker));
      await _tap(tester, find.text('Now'));
      await _tap(tester, find.text('Now'));
      final hour = await _throwHour(tester);
      await _tap(tester, find.text('OK'));
      expect(times.single!.hour, hour);

      final days = <DateTime?>[];
      await pumpIspa(
        tester,
        _Held<DateTime?>(null, days, (value, set) => IDatePicker(value: value, showTime: true, timeFormat: 'HH:mm', onChanged: set)),
        size: const Size(390, 1200),
      );
      await _tap(tester, find.byType(IDatePicker));
      await _tap(tester, find.text('Now'));
      await _tap(tester, find.text('Now'));
      final later = await _throwHour(tester);
      await _tap(tester, find.text('OK'));
      expect(days.single!.hour, later);
    });
  });

  group('a preset', () {
    testWidgets('with a time asks for its day, as the calendar does', (tester) async {
      final now = DateTime.now();
      final end = DateTime(now.year, now.month, now.day, 23, 59, 59);
      final days = <DateTime?>[];
      await pumpIspa(
        tester,
        IDatePicker(
          value: null,
          disabledDate: (date) => date.isAfter(now),
          presets: [(label: 'End of today', value: end)],
          onChanged: days.add,
        ),
      );
      await _tap(tester, find.byType(IDatePicker));
      await _tap(tester, find.text('End of today'));
      expect(days, [end]);
    });

    testWidgets('on a blocked day, or outside the limits, is not taken', (tester) async {
      final days = <DateTime?>[];
      await pumpIspa(
        tester,
        _Held<DateTime?>(
          null,
          days,
          (value, set) => IDatePicker(
            value: value,
            min: DateTime(2026, 12, 5),
            max: DateTime(2026, 12, 25),
            disabledDate: (date) => date.day == 20,
            presets: [
              (label: 'Blocked', value: DateTime(2026, 12, 20)),
              (label: 'Early', value: DateTime(2026, 12, 4)),
              (label: 'Good', value: DateTime(2026, 12, 25, 23)),
            ],
            onChanged: set,
          ),
        ),
      );
      await _tap(tester, find.byType(IDatePicker));
      for (final name in ['Blocked', 'Early']) {
        await _tap(tester, find.text(name));
        expect(days, isEmpty);
      }
      await _tap(tester, find.text('Good'));
      expect(days, [DateTime(2026, 12, 25, 23)]);

      // A month that is open in part can be chosen, as in the calendar.
      days.clear();
      await pumpIspa(
        tester,
        IDatePicker(
          value: null,
          picker: IspaPicker.month,
          min: DateTime(2026, 12, 5),
          presets: [(label: 'November', value: DateTime(2026, 11)), (label: 'December', value: DateTime(2026, 12))],
          onChanged: days.add,
        ),
      );
      await _tap(tester, find.byType(IDatePicker));
      await _tap(tester, find.text('November'));
      expect(days, isEmpty);
      await _tap(tester, find.text('December'));
      expect(days, [DateTime(2026, 12)]);

      final ranges = <IDateRange?>[];
      await pumpIspa(
        tester,
        _Held<IDateRange?>(
          null,
          ranges,
          (value, set) => IRangePicker(
            value: value,
            max: DateTime(2026, 12, 25),
            presets: [
              (label: 'Late', value: IDateRange(DateTime(2026, 12, 20), DateTime(2026, 12, 26))),
              (label: 'Good', value: IDateRange(DateTime(2026, 12, 20), DateTime(2026, 12, 25))),
            ],
            onChanged: set,
          ),
        ),
      );
      await _tap(tester, find.byType(IRangePicker));
      await _tap(tester, find.text('Late'));
      expect(ranges, isEmpty);
      await _tap(tester, find.text('Good'));
      expect(ranges, hasLength(1));
    });
  });

  group('a value in UTC', () {
    testWidgets('stays in UTC, with the day and the hour that were shown', (tester) async {
      final days = <DateTime?>[];
      await pumpIspa(
        tester,
        _Held<DateTime?>(
          DateTime.utc(2026, 12, 30, 20),
          days,
          (value, set) => IDatePicker(value: value, format: 'YYYY-MM-DD', onChanged: set),
        ),
      );
      expect(find.text('2026-12-30'), findsOneWidget);
      await _tap(tester, find.byType(IDatePicker));
      await _tap(tester, find.byKey(const ValueKey('2026-12-29')));
      expect(days, [DateTime.utc(2026, 12, 29, 20)]);
      expect(find.text('2026-12-29'), findsOneWidget);
    });

    // Run it with TZ=Etc/GMT+12 as well: there the day of UTC is another one for half of the day.
    testWidgets('Today is the day of the person, the one that the calendar marks', (tester) async {
      final days = <DateTime?>[];
      await pumpIspa(tester, IDatePicker(value: DateTime.utc(2026, 12, 1, 20), onChanged: days.add));
      await _tap(tester, find.byType(IDatePicker));
      await _tap(tester, find.text('Today'));
      final now = DateTime.now();
      expect(days, [DateTime.utc(now.year, now.month, now.day, 20)]);
    });

    testWidgets('with a time, by OK and by Now', (tester) async {
      final days = <DateTime?>[];
      await pumpIspa(
        tester,
        _Held<DateTime?>(
          DateTime.utc(2026, 12, 30, 20, 15),
          days,
          (value, set) => IDatePicker(value: value, showTime: true, timeFormat: 'HH:mm', onChanged: set),
        ),
        size: const Size(390, 1200),
      );
      await _tap(tester, find.byType(IDatePicker));
      await _tap(tester, find.byKey(const ValueKey('2026-12-29')));
      await _tap(tester, find.text('OK'));
      expect(days, [DateTime.utc(2026, 12, 29, 20, 15)]);
      await _tap(tester, find.byType(IDatePicker));
      await _tap(tester, find.text('Now'));
      await _tap(tester, find.text('OK'));
      expect(days.last!.isUtc, isTrue);
      expect(DateTime.now().difference(days.last!).inMinutes, lessThan(2));
    });

    testWidgets('in a range, whose ends keep their order', (tester) async {
      final ranges = <IDateRange?>[];
      await pumpIspa(
        tester,
        _Held<IDateRange?>(
          IDateRange(DateTime.utc(2026, 12, 7), DateTime.utc(2026, 12, 20)),
          ranges,
          (value, set) => IRangePicker(value: value, onChanged: set),
        ),
      );
      await _tap(tester, find.byType(IRangePicker));
      await _tap(tester, find.byKey(const ValueKey('2026-12-15')));
      await _tap(tester, find.byKey(const ValueKey('2026-12-10')));
      await _tap(tester, find.text('OK'));
      expect(ranges, [IDateRange(DateTime.utc(2026, 12, 10), DateTime.utc(2026, 12, 15))]);
    });
  });

  group('IEditableText that gets another record', () {
    Widget at(String value, FutureOr<String?> Function(String) save, List<String> changes) =>
        IEditableText(label: 'Name', value: value, onSave: save, onChanged: changes.add);
    Future<void> edit(WidgetTester tester, String text) async {
      await _tap(tester, find.bySemanticsLabel('Edit Name'));
      await tester.enterText(find.byType(EditableText), text);
      await tester.pump();
    }

    Future<void> save(WidgetTester tester) async {
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
    }

    testWidgets('drops the answer to the save of the old one', (tester) async {
      for (final fails in [false, true]) {
        final work = Completer<String?>();
        final changes = <String>[];
        await pumpIspa(tester, KeyedSubtree(key: ValueKey(fails), child: at('Anna', (_) => work.future, changes)));
        await edit(tester, 'Anne');
        await save(tester);
        await pumpIspa(tester, KeyedSubtree(key: ValueKey(fails), child: at('Bob', (_) => work.future, changes)));
        work.complete(fails ? 'Refused' : null);
        await tester.pumpAndSettle();
        expect(changes, isEmpty);
        expect(find.text('Bob'), findsOneWidget);
        expect(find.text('Refused'), findsNothing);
      }
    });

    testWidgets('drops it also while the new one is saved', (tester) async {
      final works = [Completer<String?>(), Completer<String?>()];
      final changes = <String>[];
      var turn = 0;
      FutureOr<String?> run(String _) => works[turn++].future;
      await pumpIspa(tester, at('Anna', run, changes));
      await edit(tester, 'Anne');
      await save(tester);
      await pumpIspa(tester, at('Bob', run, changes));
      await tester.pumpAndSettle();
      await edit(tester, 'Bobby');
      await save(tester);
      works[0].complete(null);
      await tester.pump(const Duration(milliseconds: 50));
      expect(changes, isEmpty);
      works[1].complete(null);
      await tester.pumpAndSettle();
      expect(changes, ['Bobby']);
    });

    testWidgets('does not save the text of the old one to the new one', (tester) async {
      final saved = <String>[];
      String? keep(String text) {
        saved.add(text);
        return null;
      }

      await pumpIspa(tester, at('Anna', keep, []));
      await edit(tester, 'Anne');
      await pumpIspa(tester, at('Bob', keep, []));
      await tester.pumpAndSettle();
      expect(find.text('Bob'), findsOneWidget);
      expect(find.byType(EditableText), findsNothing);
      expect(saved, isEmpty);
    });

    testWidgets('goes on when the app shows the new text early, and keeps it when the app takes it back', (tester) async {
      for (final fails in [false, true]) {
        final work = Completer<String?>();
        final changes = <String>[];
        Widget page(String value) => KeyedSubtree(key: ValueKey(fails), child: at(value, (_) => work.future, changes));
        await pumpIspa(tester, page('Anna'));
        await edit(tester, 'Anne');
        await save(tester);
        await pumpIspa(tester, page('Anne'));
        if (fails) await pumpIspa(tester, page('Anna'));
        work.complete(fails ? 'Refused' : null);
        await tester.pumpAndSettle();
        expect(changes, fails ? isEmpty : ['Anne']);
        expect(find.text('Anne'), findsOneWidget);
        expect(find.text('Refused'), fails ? findsOneWidget : findsNothing);
      }
    });

    testWidgets('goes on when the app comes late with what was saved before', (tester) async {
      final saved = <String>[];
      String? keep(String text) {
        saved.add(text);
        return null;
      }

      await pumpIspa(tester, at('Anna', keep, []));
      await edit(tester, 'Anne');
      await save(tester);
      await tester.pumpAndSettle();
      await edit(tester, 'Annex');
      await pumpIspa(tester, at('Anne', keep, []));
      await save(tester);
      await tester.pumpAndSettle();
      expect(saved, ['Anne', 'Annex']);
    });
  });
}
