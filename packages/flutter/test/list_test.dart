import 'package:flutter/rendering.dart' show RenderParagraph;
import 'package:flutter/services.dart';
import 'package:ispa_element/src/components/i_button.dart';
import 'package:ispa_element/src/components/i_card.dart';
import 'package:ispa_element/src/components/i_list.dart';
import 'package:ispa_element/src/components/i_switch.dart';

import 'harness.dart';

void main() {
  group('list', () {
    testWidgets('a row is one button with its title and description', (tester) async {
      final semantics = tester.ensureSemantics();
      var presses = 0;
      await pumpIspa(tester, IListItem(title: 'Reminders', description: 'Every day at 6:00', onPressed: () => presses++));

      expect(
        tester.getSemantics(find.byType(IListItem)),
        isSemantics(label: 'Reminders\nEvery day at 6:00', isButton: true, isEnabled: true, hasTapAction: true),
      );
      expect(findIcon(IspaIcons.chevronRight), findsOneWidget);

      await tester.tap(find.text('Every day at 6:00'));
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(presses, 2);
      semantics.dispose();
    });

    testWidgets('a row without onPressed is not a button and shows no chevron', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(tester, const IListItem(title: 'Version', trailing: Text('1.2.0')));
      expect(tester.getSemantics(find.byType(IListItem)), isSemantics(label: 'Version\n1.2.0', isButton: false, hasTapAction: false));
      expect(findIcon(IspaIcons.chevronRight), findsNothing);
      semantics.dispose();
    });

    testWidgets('trailing replaces the chevron, and a control in it is pressed on its own', (tester) async {
      var rows = 0;
      final switched = <bool>[];
      await pumpIspa(
        tester,
        IListItem(
          title: 'Sound',
          onPressed: () => rows++,
          trailing: ISwitch(value: false, onChanged: switched.add, label: 'Sound on'),
        ),
      );
      expect(findIcon(IspaIcons.chevronRight), findsNothing);
      await tester.tap(find.byType(ISwitch));
      expect(rows, 0);
      expect(switched, [true]);
    });

    testWidgets('a choice row says whether it is chosen', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(
        tester,
        IList(
          label: 'Tradition',
          children: [
            for (final name in ['North', 'South']) IListItem(title: name, selected: name == 'South', onPressed: () {}),
          ],
        ),
      );
      Matcher choice(String name, {required bool chosen}) => isSemantics(
        label: name,
        isInMutuallyExclusiveGroup: true,
        hasCheckedState: true,
        isChecked: chosen,
        isButton: false,
        hasTapAction: true,
      );
      expect(tester.getSemantics(find.widgetWithText(IListItem, 'North')), choice('North', chosen: false));
      expect(tester.getSemantics(find.widgetWithText(IListItem, 'South')), choice('South', chosen: true));
      expect(findIcon(IspaIcons.check), findsOneWidget);
      expect(findIcon(IspaIcons.chevronRight), findsNothing);
      semantics.dispose();
    });

    testWidgets('rows are at least a finger high and show the whole text at 320 wide with text twice as large', (tester) async {
      await pumpIspa(tester, IListItem(title: 'A', onPressed: () {}));
      expect(tester.getSize(find.byType(IListItem)).height, greaterThanOrEqualTo(48));

      const title = 'The first day of the lunar month and the full moon';
      await pumpIspa(
        tester,
        IListItem(title: title, trailing: const Text('Every evening at eight'), onPressed: () {}),
        textScale: 2,
        size: const Size(320, 640),
      );
      expect(tester.takeException(), isNull);
      expect(tester.renderObject<RenderParagraph>(find.text(title)).didExceedMaxLines, isFalse);
      // What stands at the end never takes more than its share.
      expect(tester.getSize(find.text('Every evening at eight')).width, lessThan((320 - 32) * 0.55));
    });

    testWidgets('descriptionLines cuts a long description', (tester) async {
      await pumpIspa(tester, IListItem(title: 'Note', description: 'word ' * 60, descriptionLines: 2));
      expect(tester.renderObject<RenderParagraph>(find.text('word ' * 60)).didExceedMaxLines, isTrue);
    });

    testWidgets('lines stand between the rows and not after the last', (tester) async {
      await pumpIspa(
        tester,
        const IList(
          title: 'Today',
          children: [
            IListItem(title: 'a'),
            IListItem(title: 'b'),
            IListItem(title: 'c'),
          ],
        ),
      );
      Border edgeOf(String title) {
        final box = tester.widget<DecoratedBox>(
          find.ancestor(of: find.widgetWithText(IListItem, title), matching: find.byType(DecoratedBox)).first,
        );
        return (box.decoration as BoxDecoration).border! as Border;
      }

      expect(edgeOf('b').top.width, 1);
      expect(edgeOf('c').top.width, 1);
      expect(
        tester.getBottomLeft(find.widgetWithText(IListItem, 'a')).dy,
        lessThanOrEqualTo(tester.getTopLeft(find.widgetWithText(IListItem, 'b')).dy),
      );
    });

    testWidgets('the title of a list is a header, with its action beside it', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(
        tester,
        IList(
          title: 'Reminders',
          action: IButton(size: IspaSize.sm, variant: IButtonVariant.link, onPressed: () {}, child: const Text('Add')),
          children: const [IListItem(title: 'a')],
        ),
      );
      expect(tester.getSemantics(find.text('Reminders')), isSemantics(label: 'Reminders', isHeader: true));
      semantics.dispose();
    });

    testWidgets('list accessible', (tester) async {
      await expectAccessible(
        tester,
        () => IList(
          title: 'Settings',
          children: [
            IListItem(leading: const IIcon(IspaIcons.clock), title: 'Reminders', description: 'Every day at 6:00', onPressed: () {}),
            IListItem(title: 'Tradition', trailing: const Text('Northern'), onPressed: () {}),
            IListItem(title: 'Chosen', selected: true, onPressed: () {}),
            const IListItem(title: 'Not available', selected: false),
            IListItem(title: 'Delete everything', danger: true, onPressed: () {}),
          ],
        ),
      );
    });
  });

  group('a card that can be pressed', () {
    testWidgets('is a button and answers the keyboard', (tester) async {
      final semantics = tester.ensureSemantics();
      var presses = 0;
      await pumpIspa(tester, ICard(onPressed: () => presses++, child: const Text('Open the day')));
      expect(tester.getSemantics(find.byType(ICard)), isSemantics(label: 'Open the day', isButton: true, hasTapAction: true));
      await tester.tap(find.byType(ICard));
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(presses, 2);
      semantics.dispose();
    });

    testWidgets('a button inside it gets its own press', (tester) async {
      final pressed = <String>[];
      await pumpIspa(
        tester,
        ICard(
          onPressed: () => pressed.add('card'),
          child: IButton(onPressed: () => pressed.add('button'), child: const Text('Save')),
        ),
      );
      await tester.tap(find.text('Save'));
      expect(pressed, ['button']);
    });

    testWidgets('a card without onPressed is no button', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(tester, const ICard(child: Text('Quiet')));
      expect(tester.getSemantics(find.text('Quiet')), isSemantics(label: 'Quiet', isButton: false, hasTapAction: false));
      semantics.dispose();
    });

    testWidgets('padding and color replace those of the card', (tester) async {
      await pumpIspa(tester, const ICard(padding: EdgeInsets.all(5), color: Color(0xFFFFEEDD), child: SizedBox(height: 10)));
      expect(tester.getSize(find.byType(ICard)).height, 20);
      final fills = tester
          .widgetList<DecoratedBox>(find.descendant(of: find.byType(ICard), matching: find.byType(DecoratedBox)))
          .map((box) => (box.decoration as BoxDecoration).color);
      expect(fills, contains(const Color(0xFFFFEEDD)));
    });

    testWidgets('pressable card accessible', (tester) async {
      await expectAccessible(tester, () => ICard(title: const Text('Address'), onPressed: () {}, child: const Text('12 Hang Bac')));
    });
  });
}
