import 'dart:ui' as ui;

import 'package:ispa_element/src/components/i_drawer.dart';
import 'package:ispa_element/src/components/i_time_picker.dart';

import 'harness.dart';

/// Opens a sheet with [count] rows that scroll.
Future<void> _open(WidgetTester tester, {int count = 40, bool dismissible = true}) async {
  await pumpIspa(
    tester,
    Builder(
      builder: (context) => GestureDetector(
        onTap: () => showIspaPanel<void>(
          context,
          dismissible: dismissible,
          builder: (_) => IspaSheet(
            title: 'Rows',
            scrolls: false,
            child: ListView(shrinkWrap: true, children: [for (var i = 0; i < count; i++) SizedBox(height: 48, child: Text('Row $i'))]),
          ),
        ),
        child: const Text('open'),
      ),
    ),
  );
  // The slop of a phone, so that the list and the sheet compete for the finger as they do there.
  tester.view.gestureSettings = const ui.GestureSettings(physicalTouchSlop: 8);
  addTearDown(tester.view.resetGestureSettings);
  await tester.tap(find.text('open'));
  await tester.pumpAndSettle();
}

double _top(WidgetTester tester) => tester.getTopLeft(find.byType(IspaSheet)).dy;

ScrollPosition _list(WidgetTester tester) => tester.state<ScrollableState>(find.byType(Scrollable).last).position;

void main() {
  for (final platform in [TargetPlatform.android, TargetPlatform.iOS]) {
    group('a list in a sheet, ${platform.name}', () {
      final variant = TargetPlatformVariant({platform});

      testWidgets('dragged down from its top it moves the sheet and closes it', (tester) async {
        await _open(tester);
        final rest = _top(tester);
        final finger = await tester.startGesture(tester.getCenter(find.text('Row 3')));
        await finger.moveBy(const Offset(0, 20));
        await finger.moveBy(const Offset(0, 100));
        await tester.pump();
        expect(_top(tester), greaterThan(rest + 80));
        expect(_list(tester).pixels, 0, reason: 'the sheet moves and not the list');

        // Back up: the sheet goes first, and only then the list.
        await finger.moveBy(const Offset(0, -60));
        await tester.pump();
        expect(_top(tester), inExclusiveRange(rest, rest + 80));
        expect(_list(tester).pixels, 0);
        await finger.moveBy(const Offset(0, -120));
        await tester.pump();
        expect(_top(tester), rest);
        expect(_list(tester).pixels, greaterThan(20));

        await finger.moveBy(const Offset(0, 500));
        await tester.pump();
        await finger.up();
        await tester.pumpAndSettle();
        expect(find.text('Rows'), findsNothing);
      }, variant: variant);

      testWidgets('a quick swipe closes it', (tester) async {
        await _open(tester);
        await tester.timedDrag(find.text('Row 2'), const Offset(0, 220), const Duration(milliseconds: 80));
        await tester.pumpAndSettle();
        expect(find.text('Rows'), findsNothing);
      }, variant: variant);

      testWidgets('a short drag springs back', (tester) async {
        await _open(tester);
        final rest = _top(tester);
        final finger = await tester.startGesture(tester.getCenter(find.text('Row 3')));
        for (var i = 0; i < 6; i++) {
          await finger.moveBy(const Offset(0, 10), timeStamp: Duration(milliseconds: 100 * i));
          await tester.pump(const Duration(milliseconds: 100));
        }
        expect(_top(tester), greaterThan(rest));
        await finger.up(timeStamp: const Duration(milliseconds: 1200));
        await tester.pumpAndSettle();
        expect(_top(tester), rest);
        expect(_list(tester).pixels, 0);
      }, variant: variant);

      testWidgets('scrolled down, a drag brings it back to its top and does not close the sheet', (tester) async {
        await _open(tester);
        final rest = _top(tester);
        _list(tester).jumpTo(100);
        await tester.pump();
        await tester.timedDrag(find.text('Row 6'), const Offset(0, 400), const Duration(milliseconds: 400));
        await tester.pump();
        expect(_top(tester), rest);
        await tester.pumpAndSettle();
        expect(find.text('Rows'), findsOneWidget);
        expect(_list(tester).pixels, 0);
      }, variant: variant);

      testWidgets('a sheet that cannot be dismissed stays', (tester) async {
        await _open(tester, dismissible: false);
        final rest = _top(tester);
        await tester.timedDrag(find.text('Row 2'), const Offset(0, 400), const Duration(milliseconds: 100));
        await tester.pumpAndSettle();
        expect(_top(tester), rest);
      }, variant: variant);

      testWidgets('the body of a drawer that is longer than the screen closes it too', (tester) async {
        await pumpIspa(
          tester,
          Builder(
            builder: (context) => GestureDetector(
              onTap: () => IDrawer.show<void>(
                context,
                title: 'Long',
                child: Column(children: [for (var i = 0; i < 60; i++) Text('Line $i')]),
              ),
              child: const Text('open'),
            ),
          ),
        );
        await tester.tap(find.text('open'));
        await tester.pumpAndSettle();
        await tester.timedDrag(find.text('Line 4'), const Offset(0, 300), const Duration(milliseconds: 120));
        await tester.pumpAndSettle();
        expect(find.text('Long'), findsNothing);
      }, variant: variant);

      testWidgets('the wheels of a time are turned and do not close the sheet', (tester) async {
        await pumpIspa(tester, ITimePicker(value: const ITime(0, 0), format: 'HH:mm', onChanged: (_) {}));
        await tester.tap(find.byType(ITimePicker));
        await tester.pumpAndSettle();
        final sheet = find.byType(IspaSheet);
        final rest = tester.getTopLeft(sheet);
        await tester.timedDrag(find.byType(ListWheelScrollView).first, const Offset(0, 200), const Duration(milliseconds: 120));
        await tester.pumpAndSettle();
        expect(tester.getTopLeft(sheet), rest);
      }, variant: variant);
    });
  }
}
