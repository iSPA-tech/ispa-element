import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:ispa_element/src/components/i_checkbox.dart';
import 'package:ispa_element/src/components/i_chip_group.dart';
import 'package:ispa_element/src/components/i_collapse.dart';
import 'package:ispa_element/src/components/i_pagination.dart';
import 'package:ispa_element/src/components/i_radio.dart';
import 'package:ispa_element/src/components/i_rate.dart';
import 'package:ispa_element/src/components/i_segmented.dart';
import 'package:ispa_element/src/components/i_slider.dart';
import 'package:ispa_element/src/components/i_switch.dart';
import 'package:ispa_element/src/components/i_tabs.dart';
import 'package:ispa_element/src/components/i_toggle_button.dart';

import 'harness.dart';

void main() {
  group('pagination', () {
    testWidgets('goes to pages and jumps; the current page does nothing', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <int>[];
      var page = 6;
      await pumpIspa(
        tester,
        StatefulBuilder(
          builder: (context, setState) => IPagination(
            current: page,
            total: 200,
            onChanged: (next) {
              changes.add(next);
              setState(() => page = next);
            },
          ),
        ),
        size: const Size(800, 600),
      );
      await tester.tap(find.text('6'));
      expect(changes, isEmpty);
      await tester.tap(find.bySemanticsLabel('Next 5 Pages'));
      await tester.pump();
      await tester.tap(find.bySemanticsLabel('Previous Page'));
      expect(changes, [11, 10]);
      await tester.pump();
      expect(
        tester.getSemantics(find.bySemanticsLabel('10')),
        isSemantics(label: '10', isButton: true, isSelected: true, hasTapAction: true),
      );
      semantics.dispose();
    });

    testWidgets('a narrow place shows the page of the pages, and a page past the end is the last one', (tester) async {
      await pumpIspa(tester, IPagination(current: 99, total: 200, onChanged: (_) {}), size: const Size(320, 640), textScale: 2);
      expect(find.text('20 / 20'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('a new page size moves a page that no longer exists', (tester) async {
      final calls = <String>[];
      await pumpIspa(
        tester,
        IPagination(current: 20, total: 200, onChanged: (p) => calls.add('page $p'), onPageSizeChanged: (s) => calls.add('size $s')),
      );
      await tester.tap(find.text('10 / page'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('50 / page'));
      await tester.pumpAndSettle();
      expect(calls, ['size 50', 'page 4']);
    });

    testWidgets('keeps the first item on screen when asked, and never goes past the end', (tester) async {
      Future<List<String>> resize(int page, int total, IPaginationKeep keep, int to) async {
        final calls = <String>[];
        await pumpIspa(
          tester,
          IPagination(
            current: page,
            total: total,
            keepOnResize: keep,
            showSizeChanger: true,
            onChanged: (p) => calls.add('page $p'),
            onPageSizeChanged: (s) => calls.add('size $s'),
          ),
        );
        await tester.tap(find.text('10 / page'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('$to / page').last);
        await tester.pumpAndSettle();
        return calls;
      }

      expect(await resize(5, 95, IPaginationKeep.item, 20), ['size 20', 'page 3']);
      expect(await resize(5, 95, IPaginationKeep.item, 50), ['size 50', 'page 1']);
      expect(await resize(5, 95, IPaginationKeep.page, 20), ['size 20']);
      expect(await resize(5, 95, IPaginationKeep.page, 50), ['size 50', 'page 2']);
      // The total shrank under the page, and no items at all.
      expect(await resize(9, 12, IPaginationKeep.item, 20), ['size 20', 'page 1']);
      expect(await resize(5, 0, IPaginationKeep.page, 20), ['size 20']);
      // The size that is on says nothing.
      expect(await resize(5, 95, IPaginationKeep.item, 10), isEmpty);
    });

    testWidgets('simple goes to the typed page', (tester) async {
      final changes = <int>[];
      await pumpIspa(tester, IPagination(current: 2, total: 100, simple: true, onChanged: changes.add));
      await tester.enterText(find.byType(EditableText), '99');
      await tester.testTextInput.receiveAction(TextInputAction.go);
      expect(changes, [10]);
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          children: [
            IPagination(current: 3, total: 40, onChanged: (_) {}),
            IPagination(
              current: 1,
              total: 500,
              onChanged: (_) {},
              onPageSizeChanged: (_) {},
              showTotal: (t, r) => '${r.first}-${r.last} of $t',
            ),
          ],
        ),
      );
    });
  });

  group('checkbox', () {
    testWidgets('the text and the box are one stop that toggles; mixed is said', (tester) async {
      final semantics = tester.ensureSemantics();
      bool? given;
      await pumpIspa(tester, ICheckbox(value: false, onChanged: (v) => given = v, child: const Text('Gift wrap')));
      expect(
        tester.getSemantics(find.byType(ICheckbox)),
        isSemantics(label: 'Gift wrap', hasCheckedState: true, isChecked: false, hasTapAction: true),
      );
      await tester.tap(find.text('Gift wrap'));
      expect(given, true);
      await pumpIspa(tester, ICheckbox(value: false, indeterminate: true, onChanged: (_) {}, label: 'All'));
      expect(tester.getSemantics(find.byType(ICheckbox)), isSemantics(label: 'All', isCheckStateMixed: true));
      semantics.dispose();
    });

    testWidgets('a group keeps the order of choosing and stops at max', (tester) async {
      var value = <String>['b'];
      await pumpIspa(
        tester,
        StatefulBuilder(
          builder: (context, setState) => ICheckboxGroup<String>(
            max: 2,
            value: value,
            onChanged: (v) => setState(() => value = v),
            options: const [
              ICheckboxOption(value: 'a', label: 'Apple'),
              ICheckboxOption(value: 'b', label: 'Banana'),
              ICheckboxOption(value: 'c', label: 'Cherry'),
            ],
          ),
        ),
      );
      await tester.tap(find.text('Apple'));
      await tester.pump();
      await tester.tap(find.text('Cherry'));
      expect(value, ['b', 'a']);
      expect(find.text('You can choose up to 2'), findsOneWidget);
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ICheckbox(value: true, onChanged: (_) {}, child: const Text('Send me the newsletter every week')),
            ICheckbox(value: true, onChanged: null, child: const Text('Disabled')),
            ICheckbox(value: false, onChanged: (_) {}, label: 'Select row'),
            ICheckboxGroup<int>(
              look: ICheckboxGroupLook.chip,
              label: 'Days',
              value: const [1],
              max: 3,
              onChanged: (_) {},
              options: const [
                ICheckboxOption(value: 1, label: 'Monday'),
                ICheckboxOption(value: 2, label: 'Tuesday'),
              ],
            ),
          ],
        ),
      );
    });
  });

  group('radio', () {
    const options = [
      IRadioOption(value: 1, label: 'Standard', description: 'Three to five days', extra: '\$4'),
      IRadioOption(value: 2, label: 'Express', disabled: true),
      IRadioOption(value: 3, label: 'Pickup'),
    ];

    testWidgets('arrows skip disabled options, wrap, and choose', (tester) async {
      final semantics = tester.ensureSemantics();
      var value = 1;
      await pumpIspa(
        tester,
        StatefulBuilder(
          builder: (context, setState) => IRadioGroup<int>(options: options, value: value, onChanged: (v) => setState(() => value = v)),
        ),
      );
      expect(
        tester.getSemantics(find.byType(IRadio<int>).first),
        isSemantics(label: 'Standard', isChecked: true, isInMutuallyExclusiveGroup: true),
      );
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(value, 3);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      expect(value, 1);
      semantics.dispose();
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            IRadioGroup<int>(options: options, value: 1, onChanged: (_) {}, label: 'Delivery'),
            IRadioGroup<int>(options: options, value: 1, onChanged: (_) {}, optionType: IRadioOptionType.card),
            IRadioGroup<int>(
              options: const [
                IRadioOption(value: 1, label: 'Day'),
                IRadioOption(value: 2, label: 'Week'),
              ],
              value: 1,
              onChanged: (_) {},
              optionType: IRadioOptionType.button,
            ),
            IRadioGroup<int>(
              options: const [
                IRadioOption(value: 1, label: 'Day'),
                IRadioOption(value: 2, label: 'Week'),
              ],
              value: 2,
              onChanged: (_) {},
              optionType: IRadioOptionType.button,
              buttonStyle: IRadioButtonStyle.solid,
            ),
          ],
        ),
      );
    });
  });

  group('switch', () {
    testWidgets('the row toggles and says its state; loading ignores presses', (tester) async {
      final semantics = tester.ensureSemantics();
      final given = <bool>[];
      await pumpIspa(tester, ISwitch(value: false, onChanged: given.add, title: 'Stock alerts', textOn: 'On', textOff: 'Off'));
      expect(tester.getSemantics(find.byType(ISwitch)), isSemantics(label: 'Stock alerts, Off', hasToggledState: true, isToggled: false));
      await tester.tap(find.text('Stock alerts'));
      expect(given, [true]);
      await pumpIspa(tester, ISwitch(value: false, loading: true, onChanged: given.add, label: 'Alerts'), reducedMotion: true);
      await tester.tap(find.byType(ISwitch));
      expect(given, [true]);
      semantics.dispose();
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ISwitch(value: true, onChanged: (_) {}, label: 'Alerts', showIcon: true),
            ISwitch(value: false, onChanged: null, label: 'Off', size: IspaSize.sm),
            ISwitch(
              value: true,
              onChanged: (_) {},
              title: 'Weekly report',
              desc: 'Sent every Monday morning',
              float: ISwitchFloat.right,
              textOn: 'Enabled',
              size: IspaSize.lg,
            ),
          ],
        ),
      );
    });
  });

  group('slider', () {
    Widget slider(List<double> changes, List<double> ends) {
      var value = 20.0;
      return StatefulBuilder(
        builder: (context, setState) => ISlider(
          label: 'Volume',
          value: value,
          step: 5,
          onChanged: (v) {
            changes.add(v);
            setState(() => value = v);
          },
          onChangeEnd: ends.add,
        ),
      );
    }

    testWidgets('tap, drag, keys and the screen reader set snapped values', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <double>[];
      final ends = <double>[];
      await pumpIspa(tester, slider(changes, ends), size: const Size(356, 640));
      final rect = tester.getRect(find.byType(ISlider));
      await tester.tapAt(rect.center);
      expect(changes, [50]);
      expect(ends, [50]);
      await tester.dragFrom(rect.center, const Offset(400, 0));
      expect(changes.last, 100);
      expect(ends.last, 100);
      await tester.pump();
      final node = tester.getSemantics(find.byType(ISlider));
      expect(node, isSemantics(label: 'Volume', value: '100', decreasedValue: '95', isSlider: true, hasDecreaseAction: true));
      tester.binding.performSemanticsAction(
        SemanticsActionEvent(type: SemanticsAction.decrease, viewId: tester.view.viewId, nodeId: node.id),
      );
      await tester.pump();
      expect(changes.last, 95);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      expect(changes.last, 0);
      semantics.dispose();
    });

    testWidgets('the handle stands at the value, from both sides', (tester) async {
      for (final direction in TextDirection.values) {
        final changes = <double>[];
        await pumpIspa(tester, ISlider(value: 25, onChanged: changes.add), textDirection: direction);
        final rect = tester.getRect(find.byType(ISlider));
        final x = 12 + (rect.width - 24) / 4;
        final handle = tester.getRect(find.byType(IspaFocusRing));
        expect(handle.center.dx, closeTo(direction == TextDirection.ltr ? rect.left + x : rect.right - x, 0.01));
        await tester.tapAt(handle.center);
        expect(changes, isEmpty, reason: 'a tap on the handle keeps the value');
      }
    });

    testWidgets('says and shows the value the way the app writes it', (tester) async {
      final semantics = tester.ensureSemantics();
      const radius = [5, 10, 20];
      await pumpIspa(
        tester,
        ISlider(label: 'Radius', value: 1, max: 2, onChanged: (_) {}, format: (value) => '${radius[value.round()]} km'),
      );
      expect(
        tester.getSemantics(find.byType(ISlider)),
        isSemantics(label: 'Radius', value: '10 km', increasedValue: '20 km', decreasedValue: '5 km', isSlider: true),
      );
      final gesture = await tester.startGesture(tester.getCenter(find.byType(ISlider)));
      await gesture.moveBy(const Offset(30, 0));
      await tester.pumpAndSettle();
      expect(find.text('10 km'), findsOneWidget);
      await gesture.up();
      await tester.pumpAndSettle();
      expect(find.text('10 km'), findsNothing);
      semantics.dispose();
    });

    testWidgets('the value over the handle shows whole in a box that clips, and at the edge of the screen', (tester) async {
      await pumpIspa(
        tester,
        ClipRect(
          child: ISlider(value: 100, onChanged: (_) {}, format: (value) => 'one hundred and more'),
        ),
      );
      final rail = tester.getRect(find.byType(ISlider));
      final gesture = await tester.startGesture(rail.centerRight - const Offset(12, 0));
      await gesture.moveBy(const Offset(-30, 0));
      await tester.pumpAndSettle();
      final value = find.text('one hundred and more');
      final clip = tester.renderObject(find.byType(ClipRect).first);
      RenderObject? parent = tester.renderObject(value);
      while (parent != null) {
        expect(parent, isNot(clip), reason: 'the box would cut the value');
        parent = parent.parent;
      }
      expect(tester.getRect(value).right, lessThan(390));
      expect(tester.getRect(value).overlaps(rail.deflate(12)), isFalse, reason: 'it does not lie on the handle');
      await gesture.up();
      await tester.pumpAndSettle();
    });

    testWidgets('a vertical drag scrolls the page, not the value', (tester) async {
      final changes = <double>[];
      await pumpIspa(tester, Column(children: [slider(changes, []), const SizedBox(height: 2000)]));
      await tester.drag(find.byType(ISlider), const Offset(0, -100));
      expect(changes, isEmpty);
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          children: [
            ISlider(value: 40, onChanged: (_) {}, label: 'Volume'),
            const ISlider(value: 70, onChanged: null, label: 'Fixed'),
          ],
        ),
      );
    });
  });

  group('rate', () {
    testWidgets('half stars by tap, the same score clears, one adjustable control', (tester) async {
      final semantics = tester.ensureSemantics();
      var value = 0.0;
      await pumpIspa(
        tester,
        StatefulBuilder(
          builder: (context, setState) =>
              IRate(value: value, allowHalf: true, label: 'Your score', onChanged: (v) => setState(() => value = v)),
        ),
      );
      final start = tester.getTopLeft(find.byType(IRate)) + const Offset(0, 24);
      await tester.tapAt(start + const Offset(48 * 2 + 10, 0));
      await tester.pump();
      expect(value, 2.5);
      expect(
        tester.getSemantics(find.byType(IRate)),
        isSemantics(label: 'Your score', value: '2.5 of 5 stars', increasedValue: '3 of 5 stars', isSlider: true),
      );
      await tester.tapAt(start + const Offset(48 * 2 + 10, 0));
      await tester.pump();
      expect(value, 0);
      await tester.dragFrom(start + const Offset(10, 0), const Offset(200, 0));
      expect(value, 4.5);
      semantics.dispose();
    });

    testWidgets('more stars than fit get narrower together and still take the tap', (tester) async {
      final given = <double>[];
      await pumpIspa(tester, IRate(value: 0, count: 10, onChanged: given.add), size: const Size(320, 640));
      expect(tester.takeException(), isNull);
      final rect = tester.getRect(find.byType(IRate));
      await tester.tapAt(rect.topLeft + Offset(rect.width / 10 * 6.5, 24));
      expect(given, [7]);
    });

    testWidgets('without a handler it is an image of the score', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(tester, const IRate(value: 3.5));
      expect(tester.getSemantics(find.byType(IRate)), isSemantics(label: '3.5 of 5 stars', isImage: true));
      semantics.dispose();
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          children: [
            IRate(value: 3, onChanged: (_) {}, label: 'Score'),
            IRate(value: 7, count: 10, onChanged: (_) {}, label: 'Score of ten'),
            const IRate(value: 2.5),
          ],
        ),
      );
    });
  });

  group('segmented', () {
    const options = [
      ISegmentedOption(value: 'd', label: 'Day'),
      ISegmentedOption(value: 'w', label: 'Week'),
      ISegmentedOption(value: 'm', label: 'Month', disabled: true),
    ];

    testWidgets('choosing gives the value once; the chosen and disabled ones give nothing', (tester) async {
      final changes = <String>[];
      await pumpIspa(tester, ISegmented<String>(options: options, value: 'd', onChanged: changes.add));
      await tester.tap(find.text('Day'));
      await tester.tap(find.text('Month'));
      await tester.tap(find.text('Week'));
      expect(changes, ['w']);
    });

    testWidgets('a cut side fades', (tester) async {
      Widget build(int count) => ISegmented<int>(
        options: [for (var i = 0; i < count; i++) ISegmentedOption(value: i, label: 'Week $i')],
        value: 0,
        onChanged: (_) {},
      );
      await pumpIspa(tester, build(3));
      await tester.pumpAndSettle();
      expect(tester.layers.whereType<ShaderMaskLayer>(), isEmpty);
      await pumpIspa(tester, build(12));
      await tester.pumpAndSettle();
      expect(tester.layers.whereType<ShaderMaskLayer>(), hasLength(1));
    });

    testWidgets('block gives every option the same share of the width, and scrolls when a label does not fit', (tester) async {
      const icons = [
        ISegmentedOption(value: 'l', label: 'List', icon: IIcon(IspaIcons.list)),
        ISegmentedOption(value: 'c', label: 'Calendar', icon: IIcon(IspaIcons.calendar)),
      ];
      Widget control() => ISegmented<String>(options: icons, value: 'l', onChanged: (_) {}, block: true);
      double share(String label) => tester.getSize(find.ancestor(of: find.text(label), matching: find.byType(Expanded)).first).width;

      await pumpIspa(tester, control());
      expect(tester.getSize(find.byType(ISegmented<String>)).width, 390 - 32);
      expect(share('List'), share('Calendar'));
      expect(share('List'), closeTo((390 - 32 - 8) / 2, 0.1));
      expect(tester.getCenter(findIcon(IspaIcons.list)).dx, lessThan(tester.getTopLeft(find.text('List')).dx));

      await pumpIspa(tester, control(), textScale: 2, size: const Size(320, 640));
      expect(tester.takeException(), isNull);
      expect(tester.renderObject<RenderParagraph>(find.text('Calendar')).size.width, greaterThan(100));
      expect(share('List'), share('Calendar'));
      expect(share('List') * 2, greaterThan(320 - 32), reason: 'the labels are whole and the row scrolls');
    });

    testWidgets('without block it is as wide as its options, and an icon is not read out', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(
        tester,
        Align(
          alignment: Alignment.centerLeft,
          child: ISegmented<String>(
            options: const [ISegmentedOption(value: 'l', label: 'List', icon: IIcon(IspaIcons.list))],
            value: 'l',
            onChanged: (_) {},
          ),
        ),
      );
      expect(tester.getSize(find.byType(ISegmented<String>)).width, lessThan(200));
      expect(tester.getSemantics(find.text('List')).label, 'List');
      semantics.dispose();
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          children: [
            ISegmented<String>(
              options: const [
                ISegmentedOption(value: 'l', label: 'List', icon: IIcon(IspaIcons.list)),
                ISegmentedOption(value: 'c', label: 'Calendar', icon: IIcon(IspaIcons.calendar)),
              ],
              value: 'c',
              onChanged: (_) {},
              block: true,
            ),
            ISegmented<String>(options: options, value: 'w', onChanged: (_) {}, label: 'Range'),
            ISegmented<String>(options: options, value: 'd', onChanged: (_) {}, size: IspaSize.sm),
          ],
        ),
      );
    });
  });

  testWidgets('the chosen segment is readable on a dark theme whose edges are light', (tester) async {
    final colors = IspaColors.dark.copyWith(borderStrong: const Color(0xFF9AAF9F));
    await pumpIspa(
      tester,
      IspaTheme(
        brightness: Brightness.dark,
        dark: IspaThemeData.dark().copyWith(colors: colors),
        child: ISegmented<String>(
          options: const [
            ISegmentedOption(value: 'd', label: 'Day'),
            ISegmentedOption(value: 'w', label: 'Week'),
          ],
          value: 'd',
          onChanged: (_) {},
        ),
      ),
      dark: true,
    );
    final fill = tester.widget<DecoratedBox>(find.descendant(of: find.byType(FractionallySizedBox), matching: find.byType(DecoratedBox)));
    expect(ispaContrast(colors.ink, (fill.decoration as BoxDecoration).color!), greaterThan(4.5));
  });

  group('chip group', () {
    const options = [
      IChipOption(value: 1, label: 'Coffee', count: 12),
      IChipOption(value: 2, label: 'Tea'),
      IChipOption(value: 3, label: 'Juice', disabled: true),
    ];

    testWidgets('a row of chips brings the chosen one into view, at first and when the value changes', (tester) async {
      var value = 7;
      late StateSetter set;
      await pumpIspa(
        tester,
        SizedBox(
          width: 240,
          child: StatefulBuilder(
            builder: (context, setState) {
              set = setState;
              return IChipGroup<int>(
                label: 'Drinks',
                wrap: false,
                clipBehavior: Clip.none,
                options: [for (var i = 0; i < 12; i++) IChipOption(value: i, label: 'Drink $i')],
                value: value,
                onChanged: (_) {},
              );
            },
          ),
        ),
      );
      await tester.pump();
      final middle = tester.getCenter(find.byType(IChipGroup<int>)).dx;
      expect(tester.getCenter(find.text('Drink 7')).dx, closeTo(middle, 16));
      set(() => value = 3);
      await tester.pumpAndSettle();
      expect(tester.getCenter(find.text('Drink 3')).dx, closeTo(middle, 16));
      expect(tester.widget<SingleChildScrollView>(find.byType(SingleChildScrollView).last).clipBehavior, Clip.none);
    });

    testWidgets('the gap between two rows is the one between two chips', (tester) async {
      await pumpIspa(
        tester,
        IChipGroup<int>(
          label: 'Size',
          options: [for (var i = 0; i < 12; i++) IChipOption(value: i, label: 'Size $i')],
          value: null,
          onChanged: (_) {},
        ),
      );
      Rect chip(int i) => tester.getRect(find.ancestor(of: find.text('Size $i'), matching: find.byType(AnimatedContainer)));
      final below = [for (var i = 1; i < 12; i++) chip(i)].firstWhere((rect) => rect.top > chip(0).top);
      expect(chip(1).left - chip(0).right, 8);
      expect(below.top - chip(0).bottom, 8);
    });

    testWidgets('multiple gives the list in the order of the options', (tester) async {
      List<int>? given;
      await pumpIspa(tester, IChipGroup<int>.multiple(label: 'Drinks', options: options, values: const [2], onChanged: (v) => given = v));
      await tester.tap(find.text('Coffee'));
      expect(given, [1, 2]);
      await tester.tap(find.text('Juice'));
      expect(given, [1, 2]);
    });

    testWidgets('multiple keeps a value whose option is not there yet', (tester) async {
      List<int>? given;
      await pumpIspa(tester, IChipGroup<int>.multiple(label: 'Drinks', options: options, values: const [9, 2], onChanged: (v) => given = v));
      await tester.tap(find.text('Coffee'));
      expect(given, [9, 1, 2]);
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          children: [
            IChipGroup<int>(label: 'Drinks', options: options, value: 1, onChanged: (_) {}),
            IChipGroup<int>.multiple(
              label: 'More',
              hideLabel: true,
              size: IspaSize.sm,
              wrap: false,
              options: options,
              values: const [2],
              onChanged: (_) {},
            ),
          ],
        ),
      );
    });
  });

  group('toggle button', () {
    testWidgets('keeps its name, says it is pressed, and ignores presses while busy', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <bool>[];
      await pumpIspa(tester, IToggleButton(label: 'Like', pressed: true, count: 4, onChanged: changes.add));
      expect(tester.getSemantics(find.byType(IToggleButton)), isSemantics(label: 'Like', value: '4', isToggled: true, isButton: true));
      await tester.tap(find.text('Like'));
      expect(changes, [false]);
      await pumpIspa(tester, IToggleButton(label: 'Like', pressed: true, loading: true, onChanged: changes.add));
      await tester.tap(find.text('Like'));
      expect(changes, [false]);
      semantics.dispose();
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Wrap(
          spacing: 8,
          children: [
            for (final icon in IToggleButtonIcon.values)
              IToggleButton(label: icon.name, icon: icon, pressed: true, count: 99, onChanged: (_) {}),
            IToggleButton(label: 'Save', pressed: false, onChanged: (_) {}),
          ],
        ),
      );
    });
  });

  group('tabs', () {
    final items = <ITabItem<String>>[
      ITabItem(
        value: 'a',
        label: 'Profile',
        builder: (_) => const Align(alignment: AlignmentDirectional.centerStart, child: ICounter()),
      ),
      ITabItem(value: 'b', label: 'Billing', builder: (_) => const Text('Invoices')),
      const ITabItem(value: 'c', label: 'Team', disabled: true),
    ];

    testWidgets('shows one panel and keeps the state of the others', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <String>[];
      await pumpIspa(tester, ITabs<String>(items: items, onChanged: changes.add));
      await tester.tap(find.text('count 0'));
      await tester.pump();
      await tester.tap(find.text('Billing'));
      await tester.pumpAndSettle();
      expect(find.text('Invoices'), findsOneWidget);
      expect(find.text('count 1'), findsNothing);
      expect(find.bySemanticsLabel('count 1'), findsNothing);
      await tester.tap(find.text('Team'));
      await tester.tap(find.text('Profile'));
      await tester.pumpAndSettle();
      expect(find.text('count 1'), findsOneWidget);
      expect(changes, ['b', 'a']);
      semantics.dispose();
    });

    testWidgets('a fade stands at the end only while tabs are hidden there', (tester) async {
      final many = [for (var i = 0; i < 12; i++) ITabItem(value: '$i', label: 'Chapter $i')];
      Widget bar(List<ITabItem<String>> items) => RepaintBoundary(
        key: const ValueKey('bar'),
        child: ITabs<String>(items: items, type: ITabsType.card),
      );

      /// How dark the sunken boxes are at the two ends of the bar, against the white below them: 0 is not to be seen.
      Future<(int, int)> ends() async {
        await tester.pumpAndSettle();
        final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('bar')));
        final bytes = (await tester.runAsync(() async => (await boundary.toImage()).toByteData(format: ui.ImageByteFormat.rawRgba)))!;
        final width = boundary.size.width.round();
        int alpha(int x) => bytes.getUint8((10 * width + x) * 4 + 3);
        return (alpha(1), alpha(width - 2));
      }

      await pumpIspa(tester, bar(many));
      var (start, end) = await ends();
      expect(start, greaterThan(200), reason: 'nothing is hidden before the first tab');
      expect(end, lessThan(40), reason: 'tabs are hidden after the last one that shows');

      final scroll = tester.state<ScrollableState>(find.byType(Scrollable).last).position;
      scroll.jumpTo(scroll.maxScrollExtent / 2);
      (start, end) = await ends();
      expect((start < 40, end < 40), (true, true));

      scroll.jumpTo(scroll.maxScrollExtent);
      (start, end) = await ends();
      expect((start < 40, end > 200), (true, true));

      await pumpIspa(tester, bar(many.take(2).toList()));
      await tester.pumpAndSettle();
      expect(tester.layers.whereType<ShaderMaskLayer>(), isEmpty, reason: 'a bar that fits costs no mask');
    });

    testWidgets('only the line moves after a choice', (tester) async {
      await pumpIspa(tester, ITabs<String>(items: items));
      await tester.pumpAndSettle();
      final line = find.descendant(of: find.byType(ITabs<String>), matching: find.byType(AnimatedPositioned));
      expect(tester.getCenter(line).dx, moreOrLessEquals(tester.getCenter(find.text('Profile')).dx));

      await tester.tap(find.text('Billing'));
      await tester.pump();
      // The frame after the choice is the one that builds what the choice shows: the bar must not build itself again in it.
      final built = <String?>[];
      debugOnRebuildDirtyWidget = (element, _) {
        if (element.widget case final Text text) built.add(text.data);
      };
      try {
        await tester.pumpAndSettle();
      } finally {
        debugOnRebuildDirtyWidget = null;
      }
      expect(built, isEmpty);
      expect(tester.getCenter(line).dx, moreOrLessEquals(tester.getCenter(find.text('Billing')).dx));
    });

    testWidgets('autoplay goes on by itself and stops at a press on the bar', (tester) async {
      final changes = <String>[];
      await pumpIspa(tester, ITabs<String>(items: items, autoplay: true, interval: const Duration(seconds: 1), onChanged: changes.add));
      for (var i = 0; i < 4; i++) {
        await tester.pump(const Duration(milliseconds: 600));
      }
      expect(changes, isNotEmpty);
      expect(changes.first, 'b');
      await tester.tap(find.text('Profile'));
      await tester.pump(const Duration(seconds: 1));
      final count = changes.length;
      await tester.pump(const Duration(seconds: 5));
      expect(changes.length, count);
      await tester.pumpWidget(const SizedBox());
    });

    testWidgets('has no pause button with reduced motion', (tester) async {
      await pumpIspa(tester, ITabs<String>(items: items, autoplay: true), reducedMotion: true);
      expect(find.byType(IspaIconButton), findsNothing);
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          spacing: 40,
          children: [
            ITabs<String>(items: items, label: 'Account'),
            ITabs<String>(items: items, type: ITabsType.card, initialValue: 'b'),
          ],
        ),
      );
    });
  });

  group('collapse', () {
    const panels = [
      ICollapsePanel(value: 1, header: 'Shipping', child: Text('Two days')),
      ICollapsePanel(value: 2, header: 'Returns', child: Text('Thirty days'), extra: Text('Free')),
    ];

    testWidgets('accordion keeps one open, and a closed panel is not read', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <List<int>>[];
      await pumpIspa(tester, ICollapse<int>(panels: panels, accordion: true, onChanged: changes.add));
      await tester.tap(find.text('Shipping'));
      await tester.pumpAndSettle();
      expect(find.bySemanticsLabel('Two days'), findsOneWidget);
      await tester.tap(find.text('Returns'));
      await tester.pumpAndSettle();
      expect(find.bySemanticsLabel('Two days'), findsNothing);
      expect(changes, [
        [1],
        [2],
      ]);
      expect(tester.getSemantics(find.bySemanticsLabel(RegExp('Returns'))), isSemantics(isButton: true, isExpanded: true));
      semantics.dispose();
    });

    testWidgets('is accessible', (tester) async {
      await expectAccessible(
        tester,
        () => const Column(
          children: [
            ICollapse<int>(panels: panels, initialValue: [1]),
            ICollapse<int>(panels: panels, ghost: true, size: IspaSize.sm),
            ICollapse<int>(panels: panels, bordered: false, initialValue: [2], size: IspaSize.lg),
          ],
        ),
      );
    });
  });
}

class ICounter extends StatefulWidget {
  const ICounter({super.key});

  @override
  State<ICounter> createState() => _ICounterState();
}

class _ICounterState extends State<ICounter> {
  int _count = 0;

  @override
  Widget build(BuildContext context) => GestureDetector(
    onTap: () => setState(() => _count++),
    child: ConstrainedBox(constraints: const BoxConstraints(minHeight: 48, minWidth: 120), child: Text('count $_count')),
  );
}
