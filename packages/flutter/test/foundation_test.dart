import 'dart:ui' show SemanticsValidationResult, Tristate;

import 'package:flutter/foundation.dart' show debugDefaultTargetPlatformOverride;
import 'package:flutter/services.dart';
import 'package:ispa_element/src/components/i_button.dart';
import 'package:ispa_element/src/components/i_form_item.dart';
import 'package:ispa_element/src/components/i_input.dart';
import 'package:ispa_element/src/components/i_input_number.dart';
import 'package:ispa_element/src/components/i_rating_summary.dart';
import 'package:ispa_element/src/components/i_textarea.dart';
import 'package:ispa_element/src/foundation/editable.dart';

import 'harness.dart';

void main() {
  group('theme', () {
    test('a primary colour of the app stays readable in both themes', () {
      for (final primary in const [Color(0xFF1E3A8A), Color(0xFFD6A84F), Color(0xFF22C55E), Color(0xFFFFFFFF), Color(0xFF000000)]) {
        for (final base in [IspaColors.light, IspaColors.dark]) {
          final colors = base.withPrimary(primary);
          expect(ispaContrast(colors.primaryInk, colors.surface), greaterThanOrEqualTo(4.5), reason: '$primary as text');
          expect(ispaContrast(colors.onPrimary, colors.primary), greaterThanOrEqualTo(4.5), reason: 'text on $primary');
        }
      }
    });

    testWidgets('without a theme the setting of the system decides', (tester) async {
      late IspaThemeData seen;
      await tester.pumpWidget(
        MediaQuery(
          data: const MediaQueryData(platformBrightness: Brightness.dark),
          child: Builder(
            builder: (context) {
              seen = IspaTheme.of(context);
              return const SizedBox();
            },
          ),
        ),
      );
      expect(seen.isDark, isTrue);
    });

    testWidgets('textScale makes the texts larger, and what is measured by them, on top of the setting of the system', (tester) async {
      Widget page(double scale) => IspaTheme(
        light: IspaThemeData.light(fontFamily: 'Roboto').copyWith(textScale: scale),
        child: const IRatingSummary(average: 4, count: 2),
      );
      double column() => tester.getSize(find.ancestor(of: find.text('5 stars'), matching: find.byType(SizedBox)).first).width;
      double size() => tester.widget<Text>(find.text('5 stars')).style!.fontSize!;

      await pumpIspa(tester, page(1));
      expect((size(), column()), (14, 58));
      await pumpIspa(tester, page(1.5));
      expect((size(), column()), (21, 87));
      await pumpIspa(tester, page(1.5), textScale: 2);
      expect((size(), column()), (21, 174));
    });

    testWidgets('texts come from the app and keep their places', (tester) async {
      late IspaText texts;
      await tester.pumpWidget(
        IspaTheme(
          t: (key, fallback) => key == 'a' ? '{n} trên {total}' : null,
          child: Builder(
            builder: (context) {
              texts = IspaTheme.textsOf(context);
              return const SizedBox();
            },
          ),
        ),
      );
      expect(texts('a', '{n} of {total}', {'n': 1, 'total': 3}), '1 trên 3');
      expect(texts('b', '{n} of {total}', {'n': 1, 'total': 3}), '1 of 3');
    });

    testWidgets('an app in Vietnamese has Vietnamese texts without a setup, and its own go before them', (tester) async {
      late IspaText texts;
      final child = Builder(
        builder: (context) {
          texts = IspaTheme.textsOf(context);
          return const SizedBox();
        },
      );
      String close() => texts('ispa.modal.close', 'Close');
      await pumpIspa(tester, child);
      expect(close(), 'Close');
      await pumpIspa(tester, child, locale: const Locale('vi'));
      expect(close(), 'Đóng');
      expect(texts('ispa.lightbox.counter', '{n} of {total}', {'n': 1, 'total': 3}), '1 trên 3');
      expect(texts('app.own', 'Own'), 'Own');
      await pumpIspa(tester, child, locale: const Locale('vi'), t: (key, fallback) => key == 'ispa.modal.ok' ? 'Vâng' : null);
      expect(texts('ispa.modal.ok', 'OK'), 'Vâng');
      expect(close(), 'Đóng');
    });
  });

  test('every icon is a path', () {
    for (final icon in [
      IspaIcons.check,
      IspaIcons.close,
      IspaIcons.search,
      IspaIcons.eye,
      IspaIcons.eyeOff,
      IspaIcons.calendar,
      IspaIcons.clock,
      IspaIcons.copy,
      IspaIcons.pencil,
      IspaIcons.star,
      IspaIcons.image,
      IspaIcons.info,
      IspaIcons.sort,
      IspaIcons.list,
      for (final tone in ['info', 'success', 'warning', 'danger', 'x']) IspaIcons.status(tone),
    ]) {
      final box = parseSvgPath(icon.path).getBounds();
      expect(box.left >= 0 && box.top >= 0 && box.right <= 20 && box.bottom <= 20, isTrue, reason: '${icon.path}: $box');
    }
  });

  group('IButton', () {
    testWidgets('is a button with a name, a target of 48 and a press beside the drawing', (tester) async {
      var presses = 0;
      await pumpIspa(tester, IButton(size: IspaSize.xs, onPressed: () => presses++, child: const Text('Save')));
      expect(
        tester.getSemantics(find.byType(IButton)),
        matchesSemantics(
          label: 'Save',
          isButton: true,
          isEnabled: true,
          hasEnabledState: true,
          isFocusable: true,
          hasTapAction: true,
          hasFocusAction: true,
        ),
      );
      final box = tester.getRect(find.byType(IButton));
      expect(box.height, 48);
      await tester.tapAt(box.topCenter + const Offset(0, 2));
      expect(presses, 1);
    });

    testWidgets('disabled and busy ignore presses; busy keeps the focus', (tester) async {
      var presses = 0;
      final focus = FocusNode();
      addTearDown(focus.dispose);
      Widget button({bool loading = false, bool enabled = true}) =>
          IButton(focusNode: focus, loading: loading, onPressed: enabled ? () => presses++ : null, child: const Text('Save'));
      await pumpIspa(tester, button());
      focus.requestFocus();
      await tester.pump();
      await pumpIspa(tester, button(loading: true));
      await tester.tap(find.text('Save'));
      expect(focus.hasFocus, isTrue);
      expect(tester.getSemantics(find.byType(IButton)).value, 'Loading');
      await pumpIspa(tester, button(enabled: false));
      await tester.tap(find.text('Save'));
      expect(presses, 0);
    });

    testWidgets('the keyboard presses it', (tester) async {
      var presses = 0;
      await pumpIspa(tester, IButton(autofocus: true, onPressed: () => presses++, child: const Text('Save')));
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.sendKeyEvent(LogicalKeyboardKey.space);
      expect(presses, 2);
    });

    testWidgets('every variant is readable and grows with the text', (tester) async {
      await expectAccessible(
        tester,
        () => Wrap(
          children: [
            for (final variant in IButtonVariant.values)
              for (final danger in [false, true]) IButton(variant: variant, danger: danger, onPressed: () {}, child: Text(variant.name)),
            IButton(done: true, variant: IButtonVariant.primary, onPressed: () {}, child: const Text('Saved')),
            IButton(shape: IButtonShape.round, icon: const IIcon(IspaIcons.plus), semanticLabel: 'Add', onPressed: () {}),
          ],
        ),
      );
    });
  });

  group('IInput', () {
    testWidgets('types, clears and counts', (tester) async {
      final changes = <String>[];
      await pumpIspa(tester, IInput(label: 'Name', allowClear: true, showCount: true, maxLength: 5, onChanged: changes.add));
      await tester.enterText(find.byType(EditableText), 'Vương ơi');
      await tester.pump();
      expect(changes.last, 'Vương');
      expect(find.text('5 / 5'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Clear'));
      await tester.pump();
      expect(changes.last, '');
      expect(find.bySemanticsLabel('Clear'), findsNothing);
      expect(tester.widget<EditableText>(find.byType(EditableText)).focusNode.hasFocus, isTrue);
    });

    testWidgets('a password can be shown', (tester) async {
      await pumpIspa(tester, const IInput(label: 'Password', password: true));
      bool hidden() => tester.widget<EditableText>(find.byType(EditableText)).obscureText;
      expect(hidden(), isTrue);
      final eye = find.bySemanticsLabel('Show password');
      expect(tester.getSemantics(eye), isSemantics(isButton: true, hasToggledState: true, isToggled: false));
      await tester.tap(eye);
      await tester.pump();
      expect(hidden(), isFalse);
      expect(tester.getSemantics(eye), isSemantics(isToggled: true));

      // The state is the one of the button: a phone calls a field that has it a switch.
      await pumpIspa(tester, const IFormItem(label: 'Password', child: IInput(password: true)));
      expect(tester.getSemantics(find.byType(EditableText)), isSemantics(isTextField: true, hasToggledState: false));
    });

    testWidgets('the form item gives it a name, a message and the error state', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(tester, const IFormItem(label: 'Email', required: true, error: 'Not an address', child: IInput()));
      await tester.pump();
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.label, 'Email');
      expect(data.hint, 'Not an address');
      expect(data.validationResult, SemanticsValidationResult.invalid);
      expect(data.flagsCollection.isRequired, Tristate.isTrue);
      expect(find.semantics.byLabel('Email'), findsOne, reason: 'the label is not read twice');
      semantics.dispose();
    });

    testWidgets('a screen reader finds it in the whole box, not only on its line of text', (tester) async {
      final semantics = tester.ensureSemantics();
      final focus = FocusNode();
      addTearDown(focus.dispose);
      final fields = {
        'Price': IInput(label: 'Price', prefix: const IIcon(IspaIcons.search), suffix: const Text('VND'), focusNode: focus),
        'Code': const IInput(label: 'Code', size: IspaSize.sm),
        'Note': const ITextarea(label: 'Note'),
        'Guests': IInputNumber(label: 'Guests', value: 2, onChanged: (_) {}),
      };
      for (final MapEntry(key: name, value: field) in fields.entries) {
        await pumpIspa(tester, field);
        final node = tester.getSemantics(find.byType(EditableText));
        expect(node.getSemanticsData().label, name, reason: 'what stands beside the text is not in the name');
        expect(node.rect.height, greaterThanOrEqualTo(48), reason: name);
        expect(node.rect.width, tester.getSize(find.byType(IspaEditableArea)).width, reason: name);
        expect(node, isSemantics(isTextField: true, hasTapAction: true), reason: name);
      }
      await pumpIspa(tester, fields['Price']!);
      expect(find.semantics.byLabel('VND'), findsOne);
      tester.semantics.tap(find.semantics.byLabel('Price'));
      await tester.pump();
      expect(focus.hasFocus, isTrue);
      semantics.dispose();
    });

    testWidgets('a message of a validator is not a part of the name of its field', (tester) async {
      final semantics = tester.ensureSemantics();
      final form = GlobalKey<FormState>();
      await pumpIspa(
        tester,
        Form(
          key: form,
          child: IFormItem(label: 'Email', extra: 'For the receipt', validator: () => 'Enter an address', child: const IInput()),
        ),
      );
      form.currentState!.validate();
      await tester.pump();
      final field = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(field.label, 'Email');
      expect(field.hint, 'Enter an address. For the receipt');
      expect(field.flagsCollection.isLiveRegion, isFalse, reason: 'the field is not read again with every letter');
      expect(tester.getSemantics(find.text('Enter an address')), isSemantics(label: 'Enter an address', isLiveRegion: true));
      semantics.dispose();
    });

    testWidgets(
      'a tap focuses it, a long press selects a word and brings handles and the menu',
      (tester) async {
        final text = TextEditingController(text: 'Hello world');
        addTearDown(text.dispose);
        await pumpIspa(tester, IInput(label: 'Text', controller: text));
        await tester.longPressAt(tester.getTopLeft(find.byType(EditableText)) + const Offset(12, 10));
        await tester.pumpAndSettle();
        expect(text.selection.textInside(text.text), 'Hello');
        expect(find.byType(IspaTextMenu), findsOneWidget);
        final copied = <Object?>[];
        tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
          if (call.method == 'Clipboard.setData') copied.add((call.arguments as Map)['text']);
          return call.method == 'Clipboard.hasStrings' ? {'value': true} : null;
        });
        await tester.tap(find.text('Copy'));
        await tester.pumpAndSettle();
        expect(copied, ['Hello']);
        expect(find.byType(IspaTextMenu), findsNothing);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.android),
    );

    testWidgets('a form item with a validator is a field of the form around it', (tester) async {
      final form = GlobalKey<FormState>();
      final name = TextEditingController();
      addTearDown(name.dispose);
      var kind = '';
      String? fromServer;
      late StateSetter update;
      await pumpIspa(
        tester,
        Form(
          key: form,
          child: StatefulBuilder(
            builder: (context, setState) {
              update = setState;
              return Column(
                children: [
                  IFormItem(
                    label: 'Name',
                    error: fromServer,
                    validator: () => name.text.isEmpty ? 'Enter a name' : null,
                    child: IInput(controller: name),
                  ),
                  IFormItem(
                    label: 'Kind',
                    validator: () => kind.isEmpty ? 'Choose a kind' : null,
                    child: IButton(onPressed: () => setState(() => kind = 'church'), child: const Text('Church')),
                  ),
                ],
              );
            },
          ),
        ),
      );
      expect(find.text('Enter a name'), findsNothing, reason: 'nothing is wrong before the first check');
      expect(form.currentState!.validate(), isFalse);
      await tester.pump();
      expect(find.text('Enter a name'), findsOneWidget);
      expect(find.text('Choose a kind'), findsOneWidget);

      // The page is not built again for the text of a controller, and the message leaves all the same.
      await tester.enterText(find.byType(EditableText), 'Saint Anne');
      await tester.pump();
      expect(find.text('Enter a name'), findsNothing);
      await tester.tap(find.text('Church'));
      await tester.pump();
      expect(find.text('Choose a kind'), findsNothing);
      expect(form.currentState!.validate(), isTrue);

      update(() => fromServer = 'This name is taken');
      await tester.pump();
      expect(find.text('This name is taken'), findsOneWidget);
    });

    testWidgets('disabled takes no focus', (tester) async {
      await pumpIspa(tester, const IInput(label: 'Text', enabled: false, initialValue: 'Fixed'));
      await tester.tap(find.byType(IInput), warnIfMissed: false);
      await tester.pump();
      expect(tester.widget<EditableText>(find.byType(EditableText)).focusNode.hasFocus, isFalse);
    });

    testWidgets('is readable and grows with the text', (tester) async {
      await expectAccessible(
        tester,
        () => Column(
          spacing: 8,
          children: [
            const IFormItem(
              label: 'Email',
              required: true,
              error: 'Not an address',
              help: 'x',
              child: IInput(initialValue: 'a@b', allowClear: true),
            ),
            const IFormItem(
              label: 'Site',
              help: 'Without the protocol',
              extra: 'You can change it later',
              child: IInput(addonBefore: Text('https://'), placeholder: 'example.com'),
            ),
            IInput(label: 'Find', search: true, placeholder: 'Find a product', onSearch: (_) {}),
            for (final size in [IspaSize.base, IspaSize.md, IspaSize.lg])
              IInput(label: size.name, size: size, password: true, initialValue: 'secret'),
          ],
        ),
      );
    });
  });

  group('panel', () {
    Widget opener(IspaSide side, {bool dismissible = true, ValueChanged<Object?>? onClosed}) => Builder(
      builder: (context) => IButton(
        onPressed: () async {
          final result = await showIspaPanel<Object>(
            context,
            side: side,
            dismissible: dismissible,
            label: 'Choices',
            builder: (context) => IspaSheet(
              title: 'Choices',
              showClose: true,
              child: Column(
                children: [
                  const SizedBox(height: 200, child: Text('Body')),
                  IButton(onPressed: () => Navigator.of(context).pop('x'), child: const Text('Pick')),
                ],
              ),
            ),
          );
          onClosed?.call(result);
        },
        child: const Text('Open'),
      ),
    );

    testWidgets('gives back what it is closed with', (tester) async {
      Object? result;
      await pumpIspa(tester, opener(IspaSide.bottom, onClosed: (value) => result = value), dark: true);
      await tester.tap(find.text('Open'));
      await tester.pumpAndSettle();
      expect(IspaTheme.of(tester.element(find.text('Body'))).isDark, isTrue, reason: 'the theme goes with it');
      await tester.tap(find.text('Pick'));
      await tester.pumpAndSettle();
      expect(result, 'x');
      expect(find.text('Body'), findsNothing);
    });

    testWidgets('closes on the dark area and when dragged down', (tester) async {
      await pumpIspa(tester, opener(IspaSide.bottom));
      for (final close in [
        () => tester.tapAt(const Offset(20, 20)),
        () => tester.drag(find.text('Body'), const Offset(0, 260)),
        () => tester.fling(find.text('Body'), const Offset(0, 80), 1200),
        () => tester.tap(find.bySemanticsLabel('Close').last),
      ]) {
        await tester.tap(find.text('Open'));
        await tester.pumpAndSettle();
        expect(find.text('Body'), findsOneWidget);
        await close();
        await tester.pumpAndSettle();
        expect(find.text('Body'), findsNothing);
      }
      await tester.tap(find.text('Open'));
      await tester.pumpAndSettle();
      await tester.drag(find.text('Body'), const Offset(0, 40));
      await tester.pumpAndSettle();
      expect(find.text('Body'), findsOneWidget, reason: 'a short drag springs back');
    });

    testWidgets('stays when it is not dismissible', (tester) async {
      await pumpIspa(tester, opener(IspaSide.bottom, dismissible: false));
      await tester.tap(find.text('Open'));
      await tester.pumpAndSettle();
      await tester.tapAt(const Offset(20, 20));
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(find.text('Body'), findsOneWidget);
    });
  });

  test('the system font of Apple stands closer, a font of the app does not', () {
    debugDefaultTargetPlatformOverride = TargetPlatform.iOS;
    expect(IspaThemeData.light().text(16).letterSpacing, closeTo(-0.31, 0.01));
    expect(IspaThemeData.light(fontFamily: 'Inter').text(16).letterSpacing, 0);
    debugDefaultTargetPlatformOverride = null;
    expect(IspaThemeData.light().text(16).letterSpacing, 0);
  });

  group('anchored', () {
    testWidgets('stays on the screen and changes sides', (tester) async {
      var dismissed = 0;
      Widget at(Alignment alignment) => SizedBox(
        height: 800,
        child: Align(
          alignment: alignment,
          child: IspaAnchored(
            open: true,
            placement: IspaPlacement.bottom,
            onDismiss: () => dismissed++,
            panel: (context) => const SizedBox(key: Key('panel'), width: 200, height: 100),
            child: const SizedBox(key: Key('anchor'), width: 40, height: 40),
          ),
        ),
      );
      for (final alignment in [Alignment.topLeft, Alignment.topRight, Alignment.bottomRight, Alignment.center]) {
        await pumpIspa(tester, at(alignment));
        await tester.pumpAndSettle();
        final panel = tester.getRect(find.byKey(const Key('panel')));
        final anchor = tester.getRect(find.byKey(const Key('anchor')));
        expect(
          const Rect.fromLTWH(0, 0, 390, 844).contains(panel.topLeft) && const Rect.fromLTWH(0, 0, 390, 844).contains(panel.bottomRight),
          isTrue,
          reason: '$alignment: $panel',
        );
        expect(panel.overlaps(anchor), isFalse, reason: '$alignment');
      }
      await tester.tapAt(const Offset(4, 4));
      expect(dismissed, 1);
    });

    testWidgets('opens and closes after the page is drawn', (tester) async {
      Widget at({required bool open}) =>
          IspaAnchored(open: open, panel: (context) => const Text('Panel'), child: const SizedBox(width: 40, height: 40));
      await pumpIspa(tester, at(open: false));
      expect(find.text('Panel'), findsNothing);
      await pumpIspa(tester, at(open: true));
      await tester.pumpAndSettle();
      expect(find.text('Panel'), findsOneWidget);
      await pumpIspa(tester, at(open: false));
      await tester.pumpAndSettle();
      expect(find.text('Panel'), findsNothing);
    });
  });
}
