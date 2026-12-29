import 'dart:ui' as ui;

import 'package:ispa_element/src/components/i_action_bar.dart';
import 'package:ispa_element/src/components/i_alert.dart';
import 'package:ispa_element/src/components/i_attention_strip.dart';
import 'package:ispa_element/src/components/i_avatar.dart';
import 'package:ispa_element/src/components/i_avatar_group.dart';
import 'package:ispa_element/src/components/i_badge.dart';
import 'package:ispa_element/src/components/i_badge_count.dart';
import 'package:ispa_element/src/components/i_button.dart';
import 'package:ispa_element/src/components/i_card.dart';
import 'package:ispa_element/src/components/i_divider.dart';
import 'package:ispa_element/src/components/i_empty.dart';
import 'package:ispa_element/src/components/i_progress.dart';
import 'package:ispa_element/src/components/i_result.dart';
import 'package:ispa_element/src/components/i_skeleton.dart';
import 'package:ispa_element/src/components/i_spin.dart';
import 'package:ispa_element/src/components/i_tabs.dart';
import 'package:ispa_element/src/components/i_tag.dart';

import 'harness.dart';

Widget _list(List<Widget> children) => Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 8, children: children);

/// Counts how often the page is painted.
class _Counted extends CustomPainter {
  int paints = 0;
  @override
  void paint(Canvas canvas, Size size) => paints++;
  @override
  bool shouldRepaint(_Counted old) => false;
}

void main() {
  group('badge', () {
    testWidgets('the cross is a 48 px button named Remove', (tester) async {
      final semantics = tester.ensureSemantics();
      var removed = 0;
      await pumpIspa(tester, IBadge(dismissible: true, onDismiss: () => removed++, child: const Text('Paid')));
      final cross = find.bySemanticsLabel('Remove');
      expect(tester.getSize(cross), const Size(48, 48));
      await tester.tap(cross);
      expect(removed, 1);
      expect(find.text('Paid'), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list([
          for (final variant in IBadgeVariant.values) IBadge(variant: variant, dot: true, child: Text(variant.name)),
          IBadge(dismissible: true, onDismiss: () {}, child: const Text('A rather long label that has to wrap somewhere')),
        ]),
      );
    });
  });

  group('badge count', () {
    testWidgets('overflow, zero and reading order', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(
        tester,
        _list(const [
          IBadgeCount(count: 120, child: Text('Inbox')),
          IBadgeCount(count: 0, child: Text('Drafts')),
          IBadgeCount(count: '0', showZero: true),
        ]),
      );
      expect(find.text('99+'), findsOneWidget);
      expect(find.text('0'), findsOneWidget);
      expect(find.bySemanticsLabel(RegExp(r'Inbox\s+99\+')), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('the count takes no place', (tester) async {
      await pumpIspa(tester, const IBadgeCount(count: 5, child: SizedBox(width: 40, height: 40)));
      expect(tester.getSize(find.byType(IBadgeCount)), const Size(40, 40));
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list([
          IBadgeCount(
            count: 4,
            child: IButton(onPressed: () {}, child: const Text('Orders')),
          ),
          const IBadgeCount(dot: true, child: Text('News')),
          for (final status in IBadgeCountStatus.values) IBadgeCount(status: status, text: status.name),
        ]),
      );
    });
  });

  group('tag', () {
    testWidgets('closes unless asked to stay', (tester) async {
      final semantics = tester.ensureSemantics();
      var closed = 0;
      var allow = false;
      await pumpIspa(tester, ITag(closable: true, canClose: () => allow, onClose: () => closed++, child: const Text('Sale')));
      await tester.tap(find.bySemanticsLabel('Close'));
      await tester.pump();
      expect(find.text('Sale'), findsOneWidget);
      allow = true;
      await tester.tap(find.bySemanticsLabel('Close'));
      await tester.pump();
      expect(find.text('Sale'), findsNothing);
      expect(closed, 1);
      semantics.dispose();
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final tone in ITagTone.values) ITag(tone: tone, child: Text(tone.name)),
            const ITag(color: Color(0xFF1E3A8A), child: Text('navy')),
            const ITag(color: Color(0xFFFDE047), closable: true, child: Text('sun')),
          ],
        ),
      );
    });
  });

  group('avatar', () {
    testWidgets('a picture that fails gives way to the initials, under the name', (tester) async {
      final semantics = tester.ensureSemantics();
      var failed = 0;
      await pumpIspa(
        tester,
        IAvatar(image: const AssetImage('missing.png'), alt: 'Lan Tran', onError: () => failed++, child: const Text('LT')),
      );
      await tester.pumpAndSettle();
      expect(find.text('LT'), findsOneWidget);
      expect(failed, 1);
      expect(find.bySemanticsLabel('Lan Tran'), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('a large photo is decoded for the size of the avatar, never too small and never larger than it is', (tester) async {
      Future<Size> decoded(int width, int height, [ImageProvider Function(ImageProvider photo)? by]) async {
        final photo = await tester.runAsync(() async {
          final recorder = ui.PictureRecorder();
          Canvas(recorder).drawPaint(Paint()..color = const Color(0xFF006F83));
          final image = await recorder.endRecording().toImage(width, height);
          return MemoryImage((await image.toByteData(format: ui.ImageByteFormat.png))!.buffer.asUint8List());
        });
        await tester.runAsync(() async {
          await pumpIspa(tester, IAvatar(image: by?.call(photo!) ?? photo!, alt: 'Lan Tran', size: IspaSize.lg));
          await precacheImage(tester.widget<Image>(find.byType(Image)).image, tester.element(find.byType(Image)));
        });
        await tester.pump();
        expect(tester.takeException(), isNull);
        final image = tester.widget<RawImage>(find.byType(RawImage)).image!;
        return Size(image.width.toDouble(), image.height.toDouble());
      }

      // 40 wide on a screen of one pixel each: a photo of 16 by 9 still covers the circle.
      expect(await decoded(1600, 900), const Size(80, 45));
      expect(await decoded(900, 1600), const Size(45, 80));
      expect(await decoded(30, 30), const Size(30, 30));
      // A size of the app's own stays.
      expect(await decoded(1600, 900, (photo) => ResizeImage(photo, width: 160)), const Size(160, 90));
    });

    testWidgets('group counts the rest', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(
        tester,
        const IAvatarGroup(
          max: 2,
          items: [
            IAvatarGroupItem(name: 'Lan Tran'),
            IAvatarGroupItem(name: 'Minh'),
            IAvatarGroupItem(name: 'An'),
            IAvatarGroupItem(name: 'Binh'),
          ],
        ),
      );
      expect(find.text('LT'), findsOneWidget);
      expect(find.text('+2'), findsOneWidget);
      expect(find.bySemanticsLabel('2 more: An, Binh'), findsOneWidget);
      expect(find.bySemanticsLabel('Members'), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list(const [
          IAvatar(alt: 'Nobody'),
          IAvatar(shape: IAvatarShape.square, size: IspaSize.lg, child: Text('MW')),
          IAvatarGroup(
            items: [
              IAvatarGroupItem(name: 'Lan Tran'),
              IAvatarGroupItem(name: 'Minh Vo'),
            ],
          ),
        ]),
      );
    });
  });

  group('card, divider, empty, result', () {
    testWidgets('a loading card shows the skeleton and not its content', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(tester, const ICard(loading: true, child: Text('Total')), reducedMotion: true);
      expect(find.text('Total'), findsNothing);
      expect(find.bySemanticsLabel('Loading'), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('empty has its own title and the result title is a heading', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(tester, _list(const [IEmpty(), IResult(status: IResultStatus.success, title: Text('Order placed'))]));
      expect(find.text('Nothing here yet'), findsOneWidget);
      expect(tester.getSemantics(find.text('Order placed')), isSemantics(isHeader: true, label: 'Order placed'));
      semantics.dispose();
    });

    testWidgets('the end of a card head takes what it needs, at most 55%, and the title the rest', (tester) async {
      Widget card(double extra) => ICard(
        size: IspaDensity.small,
        title: const Text('Delivery address of the customer and of the shop'),
        extra: SizedBox(key: const Key('extra'), width: extra, height: 20),
        child: const SizedBox(),
      );
      for (final direction in TextDirection.values) {
        await pumpIspa(tester, card(60), textDirection: direction);
        final frame = tester.getRect(find.byType(ICard)).deflate(12);
        final extra = tester.getRect(find.byKey(const Key('extra')));
        final title = tester.getRect(find.textContaining('Delivery'));
        expect(extra.width, 60);
        if (direction == TextDirection.ltr) {
          expect((title.left, title.right, extra.right), (frame.left, extra.left - 16, frame.right));
        } else {
          expect((title.right, title.left, extra.left), (frame.right, extra.right + 16, frame.left));
        }
        expect(extra.center.dy, title.center.dy);
        await pumpIspa(tester, card(900), textDirection: direction);
        expect(tester.getSize(find.byKey(const Key('extra'))).width, closeTo(frame.width * 0.55, 0.01));
      }
    });

    testWidgets('card accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list([
          ICard(
            title: const Text('Delivery address of the customer'),
            extra: IButton(size: IspaSize.sm, variant: IButtonVariant.link, onPressed: () {}, child: const Text('Edit')),
            child: const Text('12 Hang Bac, Hanoi'),
          ),
          const ICard(size: IspaDensity.small, title: Text('Note'), child: Text('Leave at the door')),
        ]),
      );
    });

    testWidgets('divider accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list([
          const IDivider(),
          for (final orientation in IDividerOrientation.values) IDivider(orientation: orientation, child: Text(orientation.name)),
          const IDivider(dashed: true, child: Text('A long text between the two lines of a divider')),
          const Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('Edit'),
              IDivider(type: IDividerType.vertical),
              Text('Copy'),
            ],
          ),
        ]),
      );
    });

    testWidgets('empty accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list([
          IEmpty(
            title: 'No orders yet',
            description: 'New orders show here.',
            action: IButton(onPressed: () {}, child: const Text('Add')),
          ),
          const IEmpty(simple: true),
        ]),
      );
    });

    testWidgets('result accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list([
          for (final status in IResultStatus.values)
            IResult(
              status: status,
              title: Text(status.name),
              subTitle: const Text('One line of explanation.'),
              child: const Text('More detail'),
            ),
        ]),
      );
    });
  });

  group('skeleton and spin', () {
    testWidgets('skeleton hands over to the content', (tester) async {
      await pumpIspa(tester, const ISkeleton(child: Text('Ready')));
      await tester.pump(const Duration(milliseconds: 500));
      expect(find.text('Ready'), findsNothing);
      await pumpIspa(tester, const ISkeleton(loading: false, child: Text('Ready')));
      await tester.pumpAndSettle();
      expect(find.text('Ready'), findsOneWidget);
    });

    testWidgets('the shimmer stands still with less movement', (tester) async {
      await pumpIspa(tester, const ISkeleton(), reducedMotion: true);
      expect(tester.hasRunningAnimations, isFalse);
    });

    testWidgets('what moves without an end does not paint the page around it', (tester) async {
      for (final moving in <Widget>[
        const ISkeleton(),
        const ISpin(),
        ITabs<int>(
          autoplay: true,
          interval: const Duration(minutes: 1),
          items: const [
            ITabItem(value: 1, label: 'One'),
            ITabItem(value: 2, label: 'Two'),
          ],
        ),
      ]) {
        final page = _Counted();
        await pumpIspa(
          tester,
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              moving,
              CustomPaint(size: const Size.square(20), painter: page),
            ],
          ),
        );
        await tester.pump(const Duration(milliseconds: 16));
        final before = page.paints;
        for (var i = 0; i < 10; i++) {
          await tester.pump(const Duration(milliseconds: 16));
        }
        expect(tester.hasRunningAnimations, isTrue, reason: '${moving.runtimeType} moves');
        expect(page.paints - before, 0, reason: '${moving.runtimeType}');
      }
    });

    testWidgets('spin blocks the content and says Loading', (tester) async {
      final semantics = tester.ensureSemantics();
      var presses = 0;
      Widget build(bool spinning) => ISpin(
        spinning: spinning,
        child: IButton(onPressed: () => presses++, child: const Text('Pay')),
      );
      await pumpIspa(tester, build(true), reducedMotion: true);
      await tester.tap(find.text('Pay'), warnIfMissed: false);
      expect(presses, 0);
      expect(find.bySemanticsLabel('Loading'), findsOneWidget);
      expect(find.bySemanticsLabel('Pay'), findsNothing);
      await pumpIspa(tester, build(false), reducedMotion: true);
      await tester.tap(find.text('Pay'));
      expect(presses, 1);
      expect(find.bySemanticsLabel('Loading'), findsNothing);
      semantics.dispose();
    });

    testWidgets('the tip stands on a surface', (tester) async {
      Finder grounds() => find.ancestor(
        of: find.text('Saving'),
        matching: find.descendant(of: find.byType(ISpin), matching: find.byType(DecoratedBox)),
      );
      for (final dark in [false, true]) {
        await pumpIspa(
          tester,
          const ISpin(tip: 'Saving', child: Text('A page of text behind the ring')),
          dark: dark,
          reducedMotion: true,
        );
        final colors = IspaTheme.of(tester.element(find.byType(ISpin))).colors;
        final fill = tester.widget<DecoratedBox>(grounds()).decoration as BoxDecoration;
        expect(fill.color, colors.surface);
      }
      // On its own there is nothing behind the text.
      await pumpIspa(tester, const ISpin(tip: 'Saving'), reducedMotion: true);
      expect(grounds(), findsNothing);
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list(const [
          ISkeleton(avatar: true),
          ISpin(tip: 'Fetching orders'),
          ISpin(size: IspaSize.lg),
          ISpin(tip: 'Saving', child: SizedBox(height: 20)),
        ]),
      );
    });
  });

  group('progress', () {
    testWidgets('clamps and says the percentage under its name', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(tester, const IProgress(percent: 140, label: 'Upload'), reducedMotion: true);
      expect(tester.getSemantics(find.byType(IProgress)), isSemantics(label: 'Upload', value: '100%'));
      semantics.dispose();
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list(const [
          IProgress(percent: 30),
          IProgress(percent: 60, status: IProgressStatus.exception, size: IspaSize.sm),
          IProgress(percent: 75, type: IProgressType.circle),
          IProgress(percent: 100, type: IProgressType.circle, size: IspaSize.sm),
        ]),
      );
    });
  });

  group('alert', () {
    testWidgets('closes itself with an animation and calls onClose', (tester) async {
      final semantics = tester.ensureSemantics();
      var closed = 0;
      await pumpIspa(tester, IAlert(dismissible: true, onClose: () => closed++, child: const Text('Saved')));
      final height = tester.getSize(find.byType(IAlert)).height;
      await tester.tap(find.bySemanticsLabel('Dismiss'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 80));
      expect(tester.getSize(find.byType(IAlert)).height, lessThan(height));
      await tester.pumpAndSettle();
      expect(find.text('Saved'), findsNothing);
      expect(closed, 1);
      semantics.dispose();
    });

    testWidgets('open is the app\'s to decide', (tester) async {
      await pumpIspa(tester, const IAlert(open: true, dismissible: true, child: Text('Stays')));
      await tester.tap(find.byType(IspaIconButton));
      await tester.pumpAndSettle();
      expect(find.text('Stays'), findsOneWidget);
      await pumpIspa(tester, const IAlert(open: false, child: Text('Stays')));
      await tester.pumpAndSettle();
      expect(find.text('Stays'), findsNothing);
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => _list([
          for (final variant in IAlertVariant.values) IAlert(variant: variant, accent: true, child: Text('A ${variant.name} message')),
          IAlert(
            variant: IAlertVariant.warning,
            title: const Text('Low stock'),
            dismissible: true,
            action: IButton(size: IspaSize.sm, onPressed: () {}, child: const Text('Restock')),
            child: const Text('Three products are almost sold out.'),
          ),
        ]),
      );
    });
  });

  group('action bar', () {
    testWidgets('shows what is selected only while open', (tester) async {
      await pumpIspa(tester, const IActionBar(variant: IActionBarVariant.bulk, count: 3));
      expect(find.text('3 selected'), findsNothing);
      await pumpIspa(tester, const IActionBar(open: true, variant: IActionBarVariant.bulk, count: 3));
      await tester.pumpAndSettle();
      expect(find.text('3 selected'), findsOneWidget);
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => IActionBar(
          open: true,
          actions: [
            IButton(variant: IButtonVariant.ghost, onPressed: () {}, child: const Text('Discard')),
            IButton(variant: IButtonVariant.primary, onPressed: () {}, child: const Text('Save')),
          ],
        ),
      );
    });
  });

  group('attention strip', () {
    testWidgets('danger first, empty rows left out, the button handles', (tester) async {
      final handled = <String>[];
      await pumpIspa(
        tester,
        IAttentionStrip(
          items: [
            IAttentionItem(key: 'posts_pending', count: 9, onPressed: () => handled.add('posts')),
            const IAttentionItem(key: 'none', count: 0),
            IAttentionItem(
              key: 'backup',
              count: true,
              label: 'Backup failed',
              tone: IAttentionTone.danger,
              onPressed: () => handled.add('backup'),
            ),
          ],
        ),
      );
      expect(find.text('Posts pending'), findsOneWidget);
      expect(find.text('None'), findsNothing);
      expect(tester.getTopLeft(find.text('Backup failed')).dy, lessThan(tester.getTopLeft(find.text('Posts pending')).dy));
      await tester.tap(find.text('Handle').first);
      expect(handled, ['backup']);
      await pumpIspa(tester, const IAttentionStrip(items: []));
      expect(tester.getSize(find.byType(IAttentionStrip)).height, 0);
    });

    testWidgets('accessible', (tester) async {
      await expectAccessible(
        tester,
        () => IAttentionStrip(
          items: [
            IAttentionItem(
              key: 'orders',
              count: 4,
              label: 'Orders waiting to be packed',
              description: 'They are late after 5 pm.',
              onPressed: () {},
            ),
            IAttentionItem(key: 'payment', count: true, tone: IAttentionTone.danger, primary: true, action: 'Set up', onPressed: () {}),
            const IAttentionItem(key: 'reviews', count: 2, disabled: true),
          ],
        ),
      );
    });
  });
}
