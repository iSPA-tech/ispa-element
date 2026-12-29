import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:ispa_element/src/components/i_breadcrumb.dart';
import 'package:ispa_element/src/components/i_copy_button.dart';
import 'package:ispa_element/src/components/i_count.dart';
import 'package:ispa_element/src/components/i_countdown.dart';
import 'package:ispa_element/src/components/i_descriptions.dart';
import 'package:ispa_element/src/components/i_qr_code.dart';
import 'package:ispa_element/src/components/i_rating_summary.dart';
import 'package:ispa_element/src/components/i_read_more.dart';
import 'package:ispa_element/src/components/i_stat_strip.dart';
import 'package:ispa_element/src/components/i_stat_tile.dart';
import 'package:ispa_element/src/components/i_statistic.dart';
import 'package:ispa_element/src/components/i_steps.dart';
import 'package:ispa_element/src/components/i_timeline.dart';
import 'package:ispa_element/src/components/i_usage_meter.dart';
import 'package:ispa_element/src/foundation/qr.dart';

import 'harness.dart';

const _long =
    'A hand-thrown stoneware mug with a matte glaze. It holds 350 ml, keeps coffee warm and goes in the dishwasher. '
    'Each one is shaped by hand, so the colour and the rim differ a little from mug to mug.';

/// The text a screen reader gets for the node that holds [finder].
String _spoken(WidgetTester tester, Finder finder) {
  final data = tester.getSemantics(finder).getSemanticsData();
  return '${data.label} ${data.value}';
}

void main() {
  testWidgets('count: a screen reader gets the final value while the digits run', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpIspa(tester, const ICount(value: 100));
    await pumpIspa(tester, const ICount(value: 200));
    await tester.pump(const Duration(milliseconds: 50));
    expect(find.text('100'), findsNothing);
    expect(find.text('200'), findsNothing);
    expect(find.bySemanticsLabel('200'), findsOneWidget);
    await tester.pumpAndSettle();
    expect(find.text('200'), findsOneWidget);
    semantics.dispose();
  });

  testWidgets('count: reduced motion and no number show at once', (tester) async {
    await pumpIspa(tester, const ICount(value: 100), reducedMotion: true);
    await pumpIspa(tester, const ICount(value: 1500), reducedMotion: true);
    expect(find.text('1,500'), findsOneWidget);
    await pumpIspa(tester, const ICount(value: null));
    expect(find.text('—'), findsOneWidget);
  });

  testWidgets('count: the odometer ends on the digits of the value', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpIspa(tester, const ICount(value: 19, mode: ICountMode.odometer));
    await pumpIspa(tester, const ICount(value: 250, mode: ICountMode.odometer));
    await tester.pumpAndSettle();
    expect(find.bySemanticsLabel('250'), findsOneWidget);
    for (final digit in ['2', '5']) {
      expect(find.text(digit), findsOneWidget);
    }
    await expectAccessible(tester, () => const ICount(value: 1234567, mode: ICountMode.odometer));
    semantics.dispose();
  });

  testWidgets('statistic: formats and reads as one', (tester) async {
    final semantics = tester.ensureSemantics();
    Widget build() => const IStatistic(title: Text('Orders'), value: '1234.5', precision: 2, suffix: Text('pcs'));
    await pumpIspa(tester, build());
    expect(find.text('1,234.50'), findsOneWidget);
    expect(_spoken(tester, find.text('Orders')), contains('1,234.50'));
    await expectAccessible(tester, build);
    semantics.dispose();
  });

  testWidgets('countdown: follows the clock, finishes once, and is right after the background', (tester) async {
    final semantics = tester.ensureSemantics();
    final start = tester.binding.clock.now();
    var jump = Duration.zero;
    var finished = 0;
    await pumpIspa(
      tester,
      ICountdown(
        to: start.add(const Duration(minutes: 2, seconds: 5)),
        units: const [CountdownUnit.minutes, CountdownUnit.seconds],
        clock: () => tester.binding.clock.now().add(jump),
        onFinish: () => finished++,
      ),
    );
    expect(find.text('02'), findsOneWidget);
    expect(_spoken(tester, find.byType(ICountdown)), contains('2 minutes left'));
    await tester.pump(const Duration(seconds: 2));
    expect(find.text('03'), findsOneWidget);
    // Time passes with no timer, as in the background.
    jump = const Duration(seconds: 100);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    expect(find.text('00'), findsOneWidget);
    expect(find.text('23'), findsOneWidget);
    await tester.pump(const Duration(seconds: 30));
    await tester.pump(const Duration(seconds: 30));
    expect(find.text('Ended'), findsOneWidget);
    expect(finished, 1);
    semantics.dispose();
  });

  testWidgets('countdown: a past date is ended and does not finish', (tester) async {
    var finished = 0;
    await pumpIspa(tester, ICountdown(to: DateTime(2020), onFinish: () => finished++));
    expect(find.text('Ended'), findsOneWidget);
    expect(finished, 0);
    for (final look in ICountdownLook.values) {
      await expectAccessible(tester, () => ICountdown(to: DateTime(2099), look: look));
    }
    await expectAccessible(tester, () => ICountdown(to: DateTime(2020)));
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('stat tile: the currency sign is on the side the locale writes it', (tester) async {
    await pumpIspa(tester, const IStatTile(label: 'Revenue', value: 1200, format: IStatFormat.currency, currency: 'USD'));
    expect(find.text(r'$1,200', findRichText: true), findsOneWidget);
    await pumpIspa(tester, const IStatTile(label: 'Rate', value: 12, format: IStatFormat.percent));
    await tester.pumpAndSettle();
    expect(find.text('12 %', findRichText: true), findsOneWidget);
  });

  testWidgets('stat tile: full value and change for a screen reader, press', (tester) async {
    final semantics = tester.ensureSemantics();
    var presses = 0;
    Widget build() => IStatTile(
      label: 'Revenue',
      value: 12400000,
      format: IStatFormat.currency,
      previous: 10000000,
      spark: const [2, 5, 3, 8],
      meter: 60,
      badge: 'On track',
      tone: IStatTone.warning,
      onPressed: () => presses++,
    );
    await pumpIspa(tester, build());
    final spoken = _spoken(tester, find.text('Revenue'));
    expect(spoken, allOf(contains('12,400,000'), contains('+24%'), contains('On track')));
    await tester.tap(find.text('Revenue'));
    expect(presses, 1);
    await expectAccessible(tester, build);
    for (final tone in IStatTone.values) {
      await expectAccessible(
        tester,
        () => IStatTile(label: 'Stock', value: 4, tone: tone, valueTone: tone, badge: 'Low', delta: -3, suffix: 'items'),
      );
    }
    await expectAccessible(tester, () => const IStatTile(label: 'Stock', loading: true, description: Text('Today')));
    semantics.dispose();
  });

  testWidgets('stat strip: two columns on a phone, an odd last tile fills the row', (tester) async {
    Widget build() => const IStatStrip(
      cols: 5,
      children: [
        IStatTile(label: 'A', value: 1),
        IStatTile(label: 'B', value: 2),
        IStatTile(label: 'C', value: 3200000000, format: IStatFormat.currency, spark: [1, 2]),
      ],
    );
    await pumpIspa(tester, build());
    final tiles = find.byType(IStatTile);
    expect(tester.getTopLeft(tiles.at(0)).dy, tester.getTopLeft(tiles.at(1)).dy);
    expect(tester.getSize(tiles.at(2)).width, greaterThan(tester.getSize(tiles.at(0)).width * 1.9));
    await expectAccessible(tester, build);
  });

  testWidgets('usage meter: used of the limit and the warning in words', (tester) async {
    final semantics = tester.ensureSemantics();
    Widget build(num docs) => IUsageMeter(
      label: 'Storage',
      unit: 'GB',
      max: 50,
      segments: [
        const IUsageMeterSegment('Photos', 30),
        IUsageMeterSegment('Documents', docs, color: IUsageMeterColor.info),
      ],
    );
    await pumpIspa(tester, build(12));
    expect(_spoken(tester, find.text('Storage')), contains('42 GB of 50 GB used. Almost at the limit'));
    await pumpIspa(tester, build(25));
    expect(find.text('Limit reached'), findsOneWidget);
    await pumpIspa(tester, build(1));
    expect(find.text('Limit reached'), findsNothing);
    expect(find.text('Almost at the limit'), findsNothing);
    for (final docs in [1, 12, 25]) {
      await expectAccessible(tester, () => build(docs));
    }
    semantics.dispose();
  });

  testWidgets('rating summary: a row picks its level and clears it', (tester) async {
    final semantics = tester.ensureSemantics();
    int? picked;
    Widget build() => StatefulBuilder(
      builder: (context, setState) => IRatingSummary(
        average: 4.5,
        count: 120,
        distribution: const {5: 90, 4: 20, 3: 10},
        filterable: true,
        value: picked,
        onChanged: (v) => setState(() => picked = v),
      ),
    );
    await pumpIspa(tester, build());
    expect(find.bySemanticsLabel(RegExp('^4.5 of 5 stars')), findsOneWidget);
    await tester.tap(find.text('4 stars'));
    await tester.pump();
    expect(picked, 4);
    expect(tester.getSemantics(find.text('4 stars')), isSemantics(isButton: true, isSelected: true));
    await tester.tap(find.text('4 stars'));
    await tester.pump();
    expect(picked, null);
    await tester.tap(find.text('5 stars'));
    await tester.pump();
    await tester.tap(find.text('Clear filter'));
    expect(picked, null);
    await expectAccessible(tester, build);
    await expectAccessible(tester, () => const IRatingSummary(average: 0, count: 0));
    semantics.dispose();
  });

  testWidgets('one star is singular in English', (tester) async {
    await pumpIspa(tester, const IRatingSummary(average: 1, count: 1, distribution: {1: 1}));
    expect(find.text('1 star'), findsOneWidget);
    expect(find.text('2 stars'), findsOneWidget);
    expect(find.text('1 review'), findsOneWidget);
    await pumpIspa(tester, const IRatingSummary(average: 1, count: 2), locale: const Locale('vi', 'VN'));
    expect(find.text('1 sao'), findsOneWidget);
    expect(find.text('2 đánh giá'), findsOneWidget);
  });

  testWidgets('descriptions: one column on a phone, more on a wide screen', (tester) async {
    final semantics = tester.ensureSemantics();
    Widget build(bool bordered) => IDescriptions(
      bordered: bordered,
      items: const [
        IDescriptionsItem(label: 'Name', value: Text('Linh Tran')),
        IDescriptionsItem(label: 'City', value: Text('Hue')),
      ],
    );
    for (final bordered in [false, true]) {
      await pumpIspa(tester, build(bordered));
      final (name, city) = (bordered ? 'Name' : 'Name:', bordered ? 'City' : 'City:');
      expect(tester.getTopLeft(find.text(city)).dy, greaterThan(tester.getTopLeft(find.text(name)).dy));
      expect(_spoken(tester, find.text(name)), contains('Linh Tran'));
      await pumpIspa(tester, build(bordered), size: const Size(900, 800));
      expect(tester.getTopLeft(find.text(city)).dy, tester.getTopLeft(find.text(name)).dy);
      await expectAccessible(tester, () => build(bordered));
    }
    semantics.dispose();
  });

  testWidgets('timeline: a list of items', (tester) async {
    final semantics = tester.ensureSemantics();
    Widget build(bool progress) => ITimeline(
      progress: progress,
      children: [for (final color in ITimelineColor.values) ITimelineItem(color: color, child: Text('Step ${color.name}'))],
    );
    await pumpIspa(tester, build(false));
    expect(tester.takeException(), isNull);
    await expectAccessible(tester, () => build(false));
    await expectAccessible(tester, () => build(true));
    semantics.dispose();
  });

  testWidgets('steps: states are spoken; they stack on a phone', (tester) async {
    final semantics = tester.ensureSemantics();
    Widget build({IStepStatus status = IStepStatus.process}) => ISteps(
      current: 1,
      status: status,
      items: const [
        IStep(title: 'Cart'),
        IStep(title: 'Payment', description: 'Card or cash'),
        IStep(title: 'Done', subTitle: 'soon'),
      ],
    );
    await pumpIspa(tester, build());
    expect(find.bySemanticsLabel('Completed, Cart'), findsOneWidget);
    expect(tester.getSemantics(find.bySemanticsLabel('2, Payment, Card or cash')), isSemantics(isSelected: true));
    expect(find.bySemanticsLabel('3, Done, soon'), findsOneWidget);
    expect(tester.getTopLeft(find.text('Payment')).dy, greaterThan(tester.getTopLeft(find.text('Cart')).dy));
    await pumpIspa(tester, build(status: IStepStatus.error), size: const Size(900, 800));
    expect(find.bySemanticsLabel('Error, Payment, Card or cash'), findsOneWidget);
    expect(tester.getTopLeft(find.text('Payment')).dy, tester.getTopLeft(find.text('Cart')).dy);
    for (final state in IStepStatus.values) {
      await expectAccessible(tester, () => build(status: state));
    }
    semantics.dispose();
  });

  testWidgets('qr code: the painted squares are those of the text, on white with a quiet zone', (tester) async {
    const text = 'https://ispa.tech';
    final code = IspaQr.encode(text, IspaQrLevel.m)!;
    const cell = 5;
    final side = (code.size + 8) * cell;
    for (final dark in [false, true]) {
      await pumpIspa(
        tester,
        RepaintBoundary(
          child: IQrCode(value: text, size: side.toDouble()),
        ),
        dark: dark,
      );
      final boundary = tester.renderObject<RenderRepaintBoundary>(
        find.ancestor(of: find.byType(IQrCode), matching: find.byType(RepaintBoundary)).first,
      );
      final bytes = (await tester.runAsync(() async {
        final image = await boundary.toImage();
        return image.toByteData(format: ui.ImageByteFormat.rawRgba);
      }))!;
      bool black(int x, int y) => bytes.getUint8((y * side + x) * 4) < 128;
      for (var row = 0; row < code.size; row++) {
        for (var column = 0; column < code.size; column++) {
          expect(black((column + 4) * cell + 2, (row + 4) * cell + 2), code.isDark(row, column), reason: '$row,$column');
        }
      }
      // The quiet zone, clear of the rounded corner.
      expect(black(side ~/ 2, 2 * cell), false);
      expect(black(2 * cell, side ~/ 2), false);
    }
  });

  testWidgets('qr code: name, value, and a text that is too long', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpIspa(tester, const IQrCode(value: 'TICKET-42', label: 'Your ticket'));
    expect(_spoken(tester, find.bySemanticsLabel('Your ticket')), 'Your ticket TICKET-42');
    await pumpIspa(tester, IQrCode(value: 'x' * 4000));
    expect(find.text('This text is too long for a QR code'), findsOneWidget);
    await expectAccessible(tester, () => const IQrCode(value: 'a', color: IQrColor.primary, icon: IIcon(IspaIcons.star)));
    await expectAccessible(tester, () => IQrCode(value: 'x' * 4000));
    semantics.dispose();
  });

  testWidgets('read more: a button only for text that is cut', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpIspa(tester, const IReadMore('Short.'));
    expect(find.text('Read more'), findsNothing);
    await pumpIspa(tester, const IReadMore(_long, lines: 2));
    final closed = tester.getSize(find.text(_long)).height;
    expect(tester.getSemantics(find.text('Read more')), isSemantics(isButton: true, isExpanded: false));
    await tester.tap(find.text('Read more'));
    await tester.pump();
    expect(tester.getSize(find.text(_long)).height, greaterThan(closed));
    expect(tester.getSemantics(find.text('Show less')), isSemantics(isButton: true, isExpanded: true));
    await expectAccessible(tester, () => const IReadMore(_long));
    semantics.dispose();
  });

  testWidgets('copy button: copies, says so, and goes back', (tester) async {
    final semantics = tester.ensureSemantics();
    final clipboard = <String>[];
    var refuse = false;
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
      if (call.method != 'Clipboard.setData') return null;
      if (refuse) throw PlatformException(code: 'refused');
      clipboard.add((call.arguments as Map)['text'] as String);
      return null;
    });
    addTearDown(() => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null));
    var errors = 0;
    await pumpIspa(tester, ICopyButton(value: 'SAVE10', onError: () => errors++));
    await tester.tap(find.text('Copy'));
    await tester.pumpAndSettle();
    expect(clipboard, ['SAVE10']);
    expect(tester.getSemantics(find.text('Copied')), isSemantics(isLiveRegion: true, isButton: true, label: 'Copied'));
    await tester.pump(const Duration(seconds: 2));
    expect(find.text('Copy'), findsOneWidget);
    refuse = true;
    await tester.tap(find.text('Copy'));
    await tester.pumpAndSettle();
    expect(find.text('Copy failed, select the text'), findsOneWidget);
    expect(errors, 1);
    await tester.pump(const Duration(seconds: 2));
    await expectAccessible(tester, () => const ICopyButton(value: 'a'));
    await expectAccessible(tester, () => const ICopyButton(value: 'a', disabled: true, label: 'Copy code'));
    semantics.dispose();
  });

  testWidgets('breadcrumb: links before the current page', (tester) async {
    final semantics = tester.ensureSemantics();
    var home = 0;
    Widget build(IBreadcrumbSeparator separator) => IBreadcrumb(
      separator: separator,
      items: [
        ICrumb('Home', onPressed: () => home++),
        const ICrumb('Kitchen'),
        ICrumb('Stoneware mug with a long name', onPressed: () {}),
      ],
    );
    await pumpIspa(tester, build(IBreadcrumbSeparator.chevron));
    await tester.tap(find.text('Home'));
    expect(home, 1);
    expect(tester.getSemantics(find.text('Home')), isSemantics(isLink: true));
    expect(tester.getSemantics(find.text('Stoneware mug with a long name')), isSemantics(isSelected: true, isLink: false));
    expect(find.bySemanticsLabel('Breadcrumb'), findsOneWidget);
    for (final separator in IBreadcrumbSeparator.values) {
      await expectAccessible(tester, () => build(separator));
    }
    semantics.dispose();
  });
}
