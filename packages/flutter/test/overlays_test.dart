import 'dart:async';
import 'dart:ui' show PointerDeviceKind;

import 'package:flutter/foundation.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:ispa_element/src/components/i_button.dart';
import 'package:ispa_element/src/components/i_drawer.dart';
import 'package:ispa_element/src/components/i_input.dart';
import 'package:ispa_element/src/components/i_lightbox.dart';
import 'package:ispa_element/src/components/i_modal.dart';
import 'package:ispa_element/src/components/i_popconfirm.dart';
import 'package:ispa_element/src/components/i_popover.dart';
import 'package:ispa_element/src/components/i_toast.dart';
import 'package:ispa_element/src/components/i_tooltip.dart';
import 'package:ispa_element/src/foundation/ring.dart';

import 'harness.dart';

/// A button "Open" that runs [open] with a context of the page.
Widget opener(void Function(BuildContext context) open) => Builder(
  builder: (context) => IButton(onPressed: () => open(context), child: const Text('Open')),
);

Future<void> tapOpen(WidgetTester tester) async {
  await tester.tap(find.text('Open'));
  await tester.pumpAndSettle();
}

/// The system's back gesture or button.
Future<void> back(WidgetTester tester) async {
  await tester.binding.handlePopRoute();
  await tester.pumpAndSettle();
}

/// The open panel in light and dark, and with large text on a small phone over a keyboard.
Future<void> expectPanel(WidgetTester tester, Widget Function() build, Future<void> Function() open, {bool contrast = true}) async {
  final semantics = tester.ensureSemantics();
  for (final dark in [false, true]) {
    await pumpIspa(tester, build(), dark: dark, reducedMotion: true);
    await open();
    if (contrast) await expectLater(tester, meetsGuideline(textContrastGuideline));
    expectStatesOnControls(tester);
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    await tester.pumpWidget(const SizedBox());
  }
  for (final keyboard in [0.0, 280.0]) {
    await pumpIspa(tester, build(), textScale: 2, size: const Size(320, 640), reducedMotion: true);
    await open();
    tester.view.viewInsets = FakeViewPadding(bottom: keyboard);
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull, reason: '320 wide, text twice as large, keyboard $keyboard');
    await tester.pumpWidget(const SizedBox());
    tester.view.resetViewInsets();
  }
  semantics.dispose();
}

/// A picture that arrives when the test says so.
class _SlowPicture extends ImageProvider<_SlowPicture> {
  final arrives = Completer<ImageInfo>();

  @override
  Future<_SlowPicture> obtainKey(ImageConfiguration configuration) => SynchronousFuture(this);

  @override
  ImageStreamCompleter loadImage(_SlowPicture key, ImageDecoderCallback decode) => OneFrameImageStreamCompleter(arrives.future);
}

final _picture = () {
  // The smallest picture there is: one transparent point.
  return MemoryImage(
    Uint8List.fromList(const [
      137,
      80,
      78,
      71,
      13,
      10,
      26,
      10,
      0,
      0,
      0,
      13,
      73,
      72,
      68,
      82,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      1,
      8,
      6,
      0,
      0,
      0,
      31,
      21,
      196,
      137,
      0,
      0,
      0,
      11,
      73,
      68,
      65,
      84,
      120,
      156,
      99,
      96,
      0,
      2,
      0,
      0,
      5,
      0,
      1,
      122,
      94,
      171,
      63,
      0,
      0,
      0,
      0,
      73,
      69,
      78,
      68,
      174,
      66,
      96,
      130,
    ]),
  );
}();

void main() {
  group('IModal', () {
    testWidgets('OK waits, stays open on false and on an error, then gives the result', (tester) async {
      var work = Completer<void>();
      Object? answer = 'none';
      var cancels = 0;
      var runs = 0;
      await pumpIspa(
        tester,
        opener((context) async {
          answer = await IModal.show<bool>(
            context,
            title: 'Rename',
            child: const Text('Body'),
            onCancel: () => cancels++,
            onOk: () {
              runs++;
              return work.future;
            },
          );
        }),
        dark: true,
      );
      await tapOpen(tester);
      expect(IspaTheme.of(tester.element(find.text('Body'))).isDark, isTrue);
      await tester.tap(find.text('OK'));
      await tester.pump();
      await tester.tap(find.text('OK'), warnIfMissed: false);
      expect(runs, 1, reason: 'a busy button does nothing');
      work.completeError(StateError('offline'));
      await tester.pumpAndSettle();
      expect(find.text('Body'), findsOneWidget);
      work = Completer<void>();
      await tester.tap(find.text('OK'));
      work.complete();
      await tester.pumpAndSettle();
      expect(find.text('Body'), findsNothing);
      expect(answer, isTrue);
      expect(cancels, 0);
    });

    testWidgets('false from onOk keeps it open, a value is the result', (tester) async {
      var ready = false;
      Object? answer;
      await pumpIspa(
        tester,
        opener((context) async {
          answer = await IModal.show<String>(context, title: 'Name', onOk: () async => ready ? 'Maria' : false);
        }),
      );
      await tapOpen(tester);
      await tester.tap(find.text('OK'));
      await tester.pumpAndSettle();
      expect(find.text('Name'), findsOneWidget);
      ready = true;
      await tester.tap(find.text('OK'));
      await tester.pumpAndSettle();
      expect(answer, 'Maria');
    });

    testWidgets('Cancel, the close button, the dark area and back cancel once each', (tester) async {
      var cancels = 0;
      final results = <Object?>[];
      await pumpIspa(
        tester,
        opener((context) async => results.add(await IModal.show<bool>(context, title: 'T', onCancel: () => cancels++))),
      );
      final semantics = tester.ensureSemantics();
      for (final close in <Future<void> Function()>[
        () => tester.tap(find.text('Cancel')),
        () => tester.tap(find.bySemanticsLabel('Close').last),
        () => tester.tapAt(const Offset(10, 10)),
        () => tester.binding.handlePopRoute(),
      ]) {
        await tapOpen(tester);
        await close();
        await tester.pumpAndSettle();
        expect(find.text('T'), findsNothing);
      }
      expect(cancels, 4);
      expect(results, [null, null, null, null]);
      semantics.dispose();
    });

    testWidgets('a dialog that the mask does not close still closes with back', (tester) async {
      await pumpIspa(tester, opener((context) => IModal.show<void>(context, title: 'T', maskClosable: false)));
      await tapOpen(tester);
      await tester.tapAt(const Offset(10, 10));
      await tester.pumpAndSettle();
      expect(find.text('T'), findsOneWidget);
      await back(tester);
      expect(find.text('T'), findsNothing);
    });

    testWidgets('confirm answers, ignores the mask and cannot be left while it works', (tester) async {
      var work = Completer<void>();
      final answers = <bool>[];
      await pumpIspa(
        tester,
        opener(
          (context) async =>
              answers.add(await IModal.confirm(context, title: 'Delete?', okText: 'Delete', danger: true, onOk: () => work.future)),
        ),
      );
      await tapOpen(tester);
      await tester.tapAt(const Offset(10, 10));
      await back(tester);
      expect(answers, [false], reason: 'back cancels, the mask did nothing');
      await tapOpen(tester);
      await tester.tap(find.text('Delete'));
      await tester.pump();
      await tester.tap(find.text('Cancel'), warnIfMissed: false);
      await tester.binding.handlePopRoute();
      await tester.pump(const Duration(seconds: 1));
      expect(find.text('Delete?'), findsOneWidget);
      work.complete();
      await tester.pumpAndSettle();
      expect(answers, [false, true]);
    });

    testWidgets('confirm with a text to type', (tester) async {
      var answer = false;
      await pumpIspa(
        tester,
        opener((context) async => answer = await IModal.confirm(context, title: 'Delete?', okText: 'Delete', confirmText: 'my-site')),
      );
      await tapOpen(tester);
      await tester.tap(find.text('Delete'), warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(find.text('Delete?'), findsOneWidget);
      await tester.enterText(find.byType(EditableText), ' my-site ');
      await tester.pump();
      await tester.tap(find.text('Delete'));
      await tester.pumpAndSettle();
      expect(answer, isTrue);
    });

    testWidgets('accessible', (tester) async {
      Widget build() => opener(
        (context) => IModal.show<void>(
          context,
          title: 'Rename the product',
          okType: IModalOkType.danger,
          child: const IInput(label: 'Product name', initialValue: 'Linen shirt'),
        ),
      );
      await expectPanel(tester, build, () => tapOpen(tester));
      await expectPanel(
        tester,
        () => opener(
          (context) => IModal.confirm(context, title: 'Delete the shop?', content: 'For good.', danger: true, confirmText: 'outlet'),
        ),
        () => tapOpen(tester),
        // OK is disabled until the text is typed.
        contrast: false,
      );
    });
  });

  testWidgets('Enter answers a question with OK, and one that destroys with Cancel', (tester) async {
    for (final danger in [false, true]) {
      bool? answer;
      await pumpIspa(
        tester,
        Builder(
          key: ValueKey(danger),
          builder: (context) => IButton(
            onPressed: () async => answer = await IModal.confirm(context, title: 'Go on?', danger: danger),
            child: const Text('Open'),
          ),
        ),
      );
      await tester.tap(find.text('Open'));
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(answer, !danger, reason: 'danger: $danger');
    }
  });

  group('IDrawer', () {
    testWidgets('a sheet drags down to close; from the side it has a close button and gives a result', (tester) async {
      Object? answer = 'none';
      await pumpIspa(
        tester,
        Column(
          children: [
            opener((context) => IDrawer.show<void>(context, title: 'Sheet', child: const Text('Body'))),
            Builder(
              builder: (context) => IButton(
                onPressed: () async => answer = await IDrawer.show<int>(
                  context,
                  side: IspaSide.right,
                  title: 'Side',
                  builder: (context) => IButton(onPressed: () => Navigator.of(context).pop(7), child: const Text('Seven')),
                ),
                child: const Text('Right'),
              ),
            ),
          ],
        ),
        dark: true,
      );
      await tapOpen(tester);
      expect(IspaTheme.of(tester.element(find.text('Body'))).isDark, isTrue);
      await tester.fling(find.text('Sheet'), const Offset(0, 300), 1200);
      await tester.pumpAndSettle();
      expect(find.text('Sheet'), findsNothing);
      await tester.tap(find.text('Right'));
      await tester.pumpAndSettle();
      expect(tester.getSize(find.byType(IDrawer)), const Size(390 * 0.85, 844));
      expect(tester.getTopRight(find.byType(IDrawer)), const Offset(390, 0));
      await tester.tap(find.text('Seven'));
      await tester.pumpAndSettle();
      expect(answer, 7);
      await tester.tap(find.text('Right'));
      await tester.pumpAndSettle();
      final semantics = tester.ensureSemantics();
      await tester.tap(find.bySemanticsLabel('Close').last);
      await tester.pumpAndSettle();
      expect(find.text('Side'), findsNothing);
      semantics.dispose();
    });

    testWidgets('accessible from every side', (tester) async {
      for (final side in [IspaSide.bottom, IspaSide.left, IspaSide.right, IspaSide.top]) {
        await expectPanel(
          tester,
          () => opener(
            (context) => IDrawer.show<void>(
              context,
              side: side,
              title: 'Order details',
              child: const Column(
                children: [
                  IInput(label: 'Note'),
                  Text('Three items are packed, one is still on its way.'),
                ],
              ),
              footer: IButton(block: true, onPressed: () {}, child: const Text('Done')),
            ),
          ),
          () => tapOpen(tester),
        );
      }
    });
  });

  group('IPopover', () {
    Widget build({ValueChanged<bool>? onOpenChange}) => Padding(
      padding: const EdgeInsets.only(top: 100),
      child: IPopover(
        title: 'Delivery',
        content: const Text('Sent the same day.'),
        onOpenChange: onOpenChange,
        child: IButton(onPressed: () {}, child: const Text('When?')),
      ),
    );

    testWidgets('a tap toggles it; a tap elsewhere, back and a screen reader work too', (tester) async {
      final semantics = tester.ensureSemantics();
      final changes = <bool>[];
      await pumpIspa(tester, build(onOpenChange: changes.add), dark: true);
      for (final close in <Future<void> Function()>[
        () => tester.tap(find.text('When?'), warnIfMissed: false),
        () => tester.tapAt(const Offset(300, 600)),
        () => tester.binding.handlePopRoute(),
      ]) {
        await tester.tap(find.text('When?'), warnIfMissed: false);
        await tester.pumpAndSettle();
        expect(find.text('Sent the same day.'), findsOneWidget);
        expect(IspaTheme.of(tester.element(find.text('Sent the same day.'))).isDark, isTrue);
        await close();
        await tester.pumpAndSettle();
        expect(find.text('Sent the same day.'), findsNothing);
      }
      expect(changes, [true, false, true, false, true, false]);
      final node = tester.getSemantics(find.bySemanticsLabel('When?'));
      expect(node, isSemantics(isButton: true, hasTapAction: true, isExpanded: false, hasExpandedState: true));
      node.owner!.performAction(node.id, SemanticsAction.tap);
      await tester.pumpAndSettle();
      expect(find.text('Sent the same day.'), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(tester, build);
      await expectPanel(tester, build, () async {
        await tester.tap(find.text('When?'), warnIfMissed: false);
        await tester.pumpAndSettle();
      });
    });
  });

  group('ITooltip', () {
    Widget build(VoidCallback onPressed) => Padding(
      padding: const EdgeInsets.only(top: 100),
      child: ITooltip(
        text: 'Copy the link',
        child: IButton(onPressed: onPressed, child: const Text('Copy')),
      ),
    );

    testWidgets('the tap stays with the child; a long press opens it for 3 seconds', (tester) async {
      final semantics = tester.ensureSemantics();
      var taps = 0;
      await pumpIspa(tester, build(() => taps++));
      final button = tester.getSemantics(find.text('Copy'));
      expect(button, isSemantics(isButton: true, tooltip: 'Copy the link', label: 'Copy', hasTapAction: true));
      await tester.tap(find.text('Copy'));
      await tester.pumpAndSettle();
      expect(taps, 1);
      expect(find.text('Copy the link'), findsNothing);
      await tester.longPress(find.text('Copy'));
      await tester.pumpAndSettle();
      expect(find.text('Copy the link'), findsOneWidget);
      expect(taps, 1);
      await tester.pump(const Duration(seconds: 3));
      await tester.pumpAndSettle();
      expect(find.text('Copy the link'), findsNothing);
      await tester.longPress(find.text('Copy'));
      await tester.pumpAndSettle();
      await tester.tapAt(const Offset(300, 600));
      await tester.pumpAndSettle();
      expect(find.text('Copy the link'), findsNothing);
      semantics.dispose();
    });

    testWidgets('a mouse opens it on hover and closes it on leaving', (tester) async {
      await pumpIspa(tester, build(() {}));
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: const Offset(300, 600));
      await mouse.moveTo(tester.getCenter(find.text('Copy')));
      await tester.pump(const Duration(milliseconds: 150));
      await tester.pumpAndSettle();
      expect(find.text('Copy the link'), findsOneWidget);
      await mouse.moveTo(const Offset(300, 600));
      await tester.pumpAndSettle();
      expect(find.text('Copy the link'), findsNothing);
      await mouse.removePointer();
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(tester, () => build(() {}));
      await pumpIspa(tester, build(() {}), textScale: 2, size: const Size(320, 640));
      await tester.longPress(find.text('Copy'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      await tester.pump(const Duration(seconds: 3));
    });
  });

  group('IPopconfirm', () {
    Widget build({FutureOr<void> Function()? onConfirm, VoidCallback? onCancel, bool disabled = false}) => IPopconfirm(
      title: 'Remove this item?',
      description: 'You can add it again.',
      danger: true,
      disabled: disabled,
      onConfirm: onConfirm,
      onCancel: onCancel,
      builder: (context, open) => IButton(onPressed: open, child: const Text('Open')),
    );

    testWidgets('OK is busy until the work ends, also when it fails; Cancel reports', (tester) async {
      var work = Completer<void>();
      var runs = 0;
      var cancels = 0;
      await pumpIspa(
        tester,
        build(
          onConfirm: () {
            runs++;
            return work.future;
          },
          onCancel: () => cancels++,
        ),
        dark: true,
      );
      for (final fail in [false, true]) {
        work = Completer<void>();
        await tapOpen(tester);
        expect(IspaTheme.of(tester.element(find.text('OK'))).isDark, isTrue);
        await tester.tap(find.text('OK'));
        await tester.pump();
        await tester.tap(find.text('OK'), warnIfMissed: false);
        await tester.tap(find.text('Cancel'), warnIfMissed: false);
        await tester.pump(const Duration(seconds: 1));
        expect(find.text('Remove this item?'), findsOneWidget);
        fail ? work.completeError(StateError('offline')) : work.complete();
        await tester.pumpAndSettle();
        expect(find.text('Remove this item?'), findsNothing);
      }
      expect(runs, 2);
      expect(cancels, 0);
      await tapOpen(tester);
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      expect(cancels, 1);
      await tapOpen(tester);
      await back(tester);
      expect(find.text('Remove this item?'), findsNothing);
      expect(cancels, 1);
    });

    testWidgets('disabled asks nothing', (tester) async {
      await pumpIspa(tester, build(disabled: true));
      await tapOpen(tester);
      expect(find.text('Remove this item?'), findsNothing);
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(tester, build);
      await expectPanel(tester, build, () => tapOpen(tester));
    });
  });

  group('ILightbox', () {
    /// Loads the picture first, so that the ring of a loading one does not turn for ever.
    Future<void> decode(WidgetTester tester) => tester.runAsync(() {
      final loaded = Completer<void>();
      _picture.resolve(ImageConfiguration.empty).addListener(ImageStreamListener((_, _) => loaded.isCompleted ? null : loaded.complete()));
      return loaded.future;
    });

    final images = [
      ILightboxImage(image: _picture, alt: 'One', caption: 'First'),
      ILightboxImage(image: _picture, alt: 'Two'),
      ILightboxImage(image: _picture, alt: 'Three', caption: 'Third'),
    ];
    Widget build() => opener((context) => ILightbox.show(context, images: images));

    testWidgets('custom actions move between the photos', (tester) async {
      final semantics = tester.ensureSemantics();
      await decode(tester);
      await pumpIspa(tester, build());
      await tapOpen(tester);
      Future<void> act(String photo, String action) async {
        final id = CustomSemanticsAction.getIdentifier(CustomSemanticsAction(label: action));
        final found = find.semantics.byPredicate((node) {
          final read = node.getSemanticsData();
          return read.label == photo && (read.customSemanticsActionIds ?? const []).contains(id);
        });
        expect(found, findsOne, reason: '$photo has "$action"');
        final node = found.evaluate().single;
        node.owner!.performAction(node.id, SemanticsAction.customAction, id);
        await tester.pumpAndSettle();
      }

      await act('One', 'Next image');
      expect(find.text('2 of 3'), findsOneWidget);
      await act('Two', 'Previous image');
      await act('One', 'Previous image');
      expect(find.text('3 of 3'), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('a photo on its own has no actions to another one', (tester) async {
      final semantics = tester.ensureSemantics();
      await decode(tester);
      await pumpIspa(tester, opener((context) => ILightbox.show(context, images: images.take(1).toList())));
      await tapOpen(tester);
      expect(find.semantics.byPredicate((node) => node.getSemanticsData().customSemanticsActionIds?.isNotEmpty ?? false), findsNothing);
      semantics.dispose();
    });

    testWidgets('swipes and wraps, zooms without paging, closes by dragging down', (tester) async {
      await decode(tester);
      await pumpIspa(tester, build());
      await tapOpen(tester);
      expect(find.text('1 of 3'), findsOneWidget);
      await tester.fling(find.byType(PageView), const Offset(300, 0), 1000);
      await tester.pumpAndSettle();
      expect(find.text('3 of 3'), findsOneWidget);
      expect(find.text('Third'), findsOneWidget);
      await tester.fling(find.byType(PageView), const Offset(-300, 0), 1000);
      await tester.pumpAndSettle();
      expect(find.text('1 of 3'), findsOneWidget);

      final middle = tester.getCenter(find.byType(PageView));
      await tester.tapAt(middle);
      await tester.pump(const Duration(milliseconds: 80));
      await tester.tapAt(middle);
      await tester.pumpAndSettle();
      expect(tester.widget<InteractiveViewer>(find.byType(InteractiveViewer)).panEnabled, isTrue);
      await tester.fling(find.byType(PageView), const Offset(-300, 0), 1000);
      await tester.pumpAndSettle();
      await tester.fling(find.byType(PageView), const Offset(0, 300), 1000);
      await tester.pumpAndSettle();
      expect(find.text('1 of 3'), findsOneWidget, reason: 'a zoomed picture moves, it does not page or close');

      final semantics = tester.ensureSemantics();
      expect(tester.getSemantics(find.bySemanticsLabel('Zoom')), isSemantics(label: 'Zoom', isButton: true, isToggled: true));
      await tester.tap(find.bySemanticsLabel('Zoom'));
      await tester.pumpAndSettle();
      expect(tester.widget<InteractiveViewer>(find.byType(InteractiveViewer)).panEnabled, isFalse);
      await tester.drag(find.byType(PageView), const Offset(0, 250));
      await tester.pumpAndSettle();
      expect(find.byType(ILightbox), findsNothing);
      semantics.dispose();
    });

    testWidgets('shows that a picture is loading, then the picture, or that it failed', (tester) async {
      final semantics = tester.ensureSemantics();
      final slow = _SlowPicture();
      await pumpIspa(
        tester,
        opener(
          (context) => ILightbox.show(
            context,
            images: [ILightboxImage(image: slow, alt: 'Slow')],
          ),
        ),
      );
      await tester.tap(find.text('Open'));
      await tester.pump();
      await tester.pump(const Duration(seconds: 1));
      expect(find.byType(IspaRing), findsOneWidget);
      expect(find.bySemanticsLabel('Loading'), findsOneWidget);
      slow.arrives.complete(ImageInfo(image: (await tester.runAsync(() => createTestImage(width: 4, height: 4)))!));
      await tester.pumpAndSettle();
      expect(find.byType(IspaRing), findsNothing);
      await tester.tap(find.bySemanticsLabel('Close').last);
      await tester.pumpAndSettle();

      final broken = _SlowPicture();
      await pumpIspa(
        tester,
        opener(
          (context) => ILightbox.show(
            context,
            images: [ILightboxImage(image: broken, alt: 'Broken')],
          ),
        ),
      );
      await tester.tap(find.text('Open'));
      await tester.pump();
      broken.arrives.completeError('gone');
      await tester.pumpAndSettle();
      expect(find.byType(IspaRing), findsNothing);
      expect(find.bySemanticsLabel('Broken'), findsWidgets);
      semantics.dispose();
    });

    testWidgets('a quick flick turns the page and closes, a pinch zooms', (tester) async {
      await decode(tester);
      await pumpIspa(tester, build());
      await tapOpen(tester);
      // A quick finger goes far between two events of the screen, unlike a fling here, which takes many small steps.
      Future<void> flick(Offset step) async {
        final finger = await tester.startGesture(tester.getCenter(find.byType(PageView)));
        for (var i = 1; i <= 4; i++) {
          await finger.moveBy(step, timeStamp: Duration(milliseconds: 16 * i));
        }
        await finger.up(timeStamp: const Duration(milliseconds: 64));
        await tester.pumpAndSettle();
      }

      await flick(const Offset(-60, 0));
      expect(find.text('2 of 3'), findsOneWidget);
      await flick(const Offset(60, 0));
      expect(find.text('1 of 3'), findsOneWidget);

      final middle = tester.getCenter(find.byType(PageView));
      final one = await tester.startGesture(middle - const Offset(20, 0));
      final two = await tester.startGesture(middle + const Offset(20, 0));
      await tester.pump();
      for (var i = 0; i < 4; i++) {
        await one.moveBy(const Offset(-15, 0));
        await two.moveBy(const Offset(15, 0));
      }
      await one.up();
      await two.up();
      await tester.pumpAndSettle();
      InteractiveViewer viewer() => tester.widget(find.byType(InteractiveViewer));
      expect(viewer().panEnabled, isTrue, reason: 'zoomed');
      final before = viewer().transformationController!.value.getTranslation().x;
      await flick(const Offset(20, 0));
      expect(find.text('1 of 3'), findsOneWidget);
      expect(viewer().transformationController!.value.getTranslation().x, isNot(before), reason: 'one finger moves a zoomed picture');

      await tester.tapAt(middle);
      await tester.pump(const Duration(milliseconds: 80));
      await tester.tapAt(middle);
      await tester.pumpAndSettle();
      await flick(const Offset(0, 60));
      expect(find.byType(ILightbox), findsNothing);
    });

    testWidgets(
      'the clock of the phone is light on the black, and gets its colour back',
      (tester) async {
        await decode(tester);
        await pumpIspa(tester, build());
        await tapOpen(tester);
        expect(SystemChrome.latestStyle!.statusBarIconBrightness, Brightness.light);
        expect(SystemChrome.latestStyle!.statusBarBrightness, Brightness.dark);
        expect(SystemChrome.latestStyle!.systemNavigationBarColor, isNull);
        await back(tester);
        expect(SystemChrome.latestStyle!.statusBarIconBrightness, Brightness.dark);
        expect(SystemChrome.latestStyle!.statusBarBrightness, Brightness.light);

        // A page with colours of its own keeps them.
        const own = SystemUiOverlayStyle(
          statusBarBrightness: Brightness.dark,
          statusBarIconBrightness: Brightness.light,
          statusBarColor: Color(0xFF123456),
        );
        await tester.pumpWidget(
          WidgetsApp(
            color: const Color(0xFF006F83),
            pageRouteBuilder: <T>(settings, builder) =>
                PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
            home: AnnotatedRegion(
              value: own,
              child: SizedBox.expand(child: Center(child: build())),
            ),
          ),
        );
        await tapOpen(tester);
        await back(tester);
        expect(SystemChrome.latestStyle!.statusBarIconBrightness, Brightness.light);
        expect(SystemChrome.latestStyle!.statusBarColor, const Color(0xFF123456));
      },
      variant: const TargetPlatformVariant({TargetPlatform.android, TargetPlatform.iOS}),
    );

    testWidgets('previous and next on a wide screen, arrow keys and the close button', (tester) async {
      final semantics = tester.ensureSemantics();
      await decode(tester);
      await pumpIspa(tester, build(), size: const Size(800, 600));
      await tapOpen(tester);
      await tester.tap(find.bySemanticsLabel('Previous image'));
      await tester.pumpAndSettle();
      expect(find.text('3 of 3'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      expect(find.text('1 of 3'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Close').last);
      await tester.pumpAndSettle();
      expect(find.byType(ILightbox), findsNothing);
      semantics.dispose();
    });

    testWidgets('accessible', (tester) async {
      await decode(tester);
      // The text lies on black, not on the page behind, which is what the contrast check would read.
      await expectPanel(tester, build, () => tapOpen(tester), contrast: false);
    });
  });

  group('IToast', () {
    late IToastController toast;
    Widget build() => IToaster(
      child: SizedBox(
        width: double.infinity,
        height: 600,
        child: Builder(
          builder: (context) {
            toast = IToast.of(context);
            return const SizedBox();
          },
        ),
      ),
    );

    testWidgets('keeps the insets free, and only the keyboard when it is open', (tester) async {
      addTearDown(tester.view.reset);
      Widget app(double keyboard) => MediaQuery(
        data: MediaQueryData(
          size: const Size(390, 844),
          viewPadding: const EdgeInsets.only(bottom: 34),
          viewInsets: EdgeInsets.only(bottom: keyboard),
        ),
        child: Directionality(
          textDirection: TextDirection.ltr,
          child: IToaster(
            insets: const EdgeInsets.only(bottom: 60),
            child: Builder(
              builder: (context) {
                toast = IToast.of(context);
                return const SizedBox.expand();
              },
            ),
          ),
        ),
      );
      tester.view
        ..physicalSize = const Size(390, 844)
        ..devicePixelRatio = 1;
      double free() => 844 - tester.getBottomLeft(find.ancestor(of: find.text('Saved'), matching: find.byType(DecoratedBox)).last).dy;
      await tester.pumpWidget(app(0));
      toast.success('Saved', duration: 0);
      await tester.pumpAndSettle();
      expect(free(), 34 + 60 + 12);
      await tester.pumpWidget(app(300));
      await tester.pumpAndSettle();
      expect(free(), 300 + 12);
    });

    testWidgets('leaves by itself, waits under a finger, and goes by button, swipe or action', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(tester, build());
      var closed = 0;
      toast.success('Saved', onClose: () => closed++);
      await tester.pumpAndSettle();
      final finger = await tester.startGesture(tester.getCenter(find.text('Saved')));
      await tester.pump(const Duration(seconds: 5));
      expect(find.text('Saved'), findsOneWidget);
      await finger.up();
      await tester.pump(const Duration(seconds: 4));
      await tester.pumpAndSettle();
      expect(find.text('Saved'), findsNothing);
      expect(closed, 1);

      toast.info('By button', duration: 0);
      await tester.pumpAndSettle();
      await tester.tap(find.bySemanticsLabel('Dismiss'));
      await tester.pumpAndSettle();
      expect(find.text('By button'), findsNothing);

      for (final way in [const Offset(200, 0), const Offset(-200, 0), const Offset(0, 100)]) {
        toast.info('By swipe', duration: 0);
        await tester.pumpAndSettle();
        await tester.drag(find.text('By swipe'), way);
        await tester.pumpAndSettle();
        expect(find.text('By swipe'), findsNothing, reason: '$way');
      }

      var undone = 0;
      toast.info(
        'Archived',
        action: ToastAction(label: 'Undo', onPressed: () => undone++),
      );
      await tester.pumpAndSettle();
      await tester.pump(const Duration(seconds: 5));
      expect(find.text('Archived'), findsOneWidget, reason: 'with an action it stays 10 seconds');
      await tester.tap(find.text('Undo'));
      await tester.pumpAndSettle();
      expect(undone, 1);
      expect(find.text('Archived'), findsNothing);
      semantics.dispose();
    });

    testWidgets('replaces by key, keeps five, follows a future and is read aloud', (tester) async {
      await pumpIspa(tester, build(), dark: true);
      final work = Completer<int>();
      final result = toast.promise(work.future, loading: 'Importing', success: (n) => '$n imported', error: (_) => 'Failed');
      await tester.pump(const Duration(seconds: 10));
      expect(find.text('Importing'), findsOneWidget);
      work.complete(3);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));
      expect(find.text('3 imported'), findsOneWidget);
      expect(find.text('Importing'), findsNothing);
      expect(await result, 3);

      toast.close();
      final failed = toast.promise(Future<int>.error('no'), loading: 'Sending', success: (_) => 'Sent', error: (e) => 'Failed: $e');
      await expectLater(failed, throwsA('no'));
      await tester.pumpAndSettle();
      expect(find.text('Failed: no'), findsOneWidget);

      toast.close();
      for (var i = 1; i <= 6; i++) {
        toast.info('Message $i', duration: 0);
      }
      await tester.pumpAndSettle();
      expect(find.text('Message 1'), findsNothing);
      expect(find.text('Message 6'), findsOneWidget);
      toast.close();
      await tester.pumpAndSettle();

      tester.takeAnnouncements();
      final id = toast.error('No connection', duration: 0);
      toast.update(id, 'Back online', variant: ToastVariant.success, duration: 0);
      await tester.pumpAndSettle();
      expect(find.text('No connection'), findsNothing);
      final said = tester.takeAnnouncements();
      final heard = [for (final a in said) (a.message, a.assertiveness)];
      expect(heard, [('No connection', Assertiveness.assertive), ('Back online', Assertiveness.polite)]);

      toast.info('Turn on the location', key: 'location', duration: 0);
      toast.info('Turn on the location', key: 'location', duration: 0);
      await tester.pumpAndSettle();
      expect(tester.takeAnnouncements(), hasLength(2), reason: 'the same message again is news again');
      toast.close();
      await tester.pumpAndSettle();
    });

    testWidgets('accessible, also five at once on a small screen', (tester) async {
      final semantics = tester.ensureSemantics();
      for (final dark in [false, true]) {
        await pumpIspa(tester, build(), dark: dark, reducedMotion: true);
        toast.error('The payment could not be taken', duration: 0);
        toast.info('Product archived', duration: 0, action: const ToastAction(label: 'Undo'));
        await tester.pumpAndSettle();
        await expectLater(tester, meetsGuideline(textContrastGuideline));
        await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
        await tester.pumpWidget(const SizedBox());
      }
      await pumpIspa(tester, build(), textScale: 2, size: const Size(320, 640), reducedMotion: true);
      for (var i = 0; i < 5; i++) {
        toast.warning('The stock of the linen shirt is running low', duration: 0, action: const ToastAction(label: 'Order more'));
      }
      tester.view.viewInsets = const FakeViewPadding(bottom: 280);
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      semantics.dispose();
    });
  });
}
