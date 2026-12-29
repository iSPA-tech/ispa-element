import 'dart:async';

import 'package:ispa_element/src/components/i_editable_text.dart';
import 'package:ispa_element/src/components/i_input.dart';
import 'package:ispa_element/src/components/i_input_number.dart';
import 'package:ispa_element/src/components/i_select.dart';
import 'package:ispa_element/src/components/i_textarea.dart';
import 'package:ispa_element/src/foundation/editable.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

import 'harness.dart';

const _options = <ISelectEntry<String>>[
  ISelectGroup('North', [ISelectOption('hn', 'Hà Nội'), ISelectOption('hp', 'Hải Phòng', disabled: true)]),
  ISelectGroup('Central', [ISelectOption('dn', 'Đà Nẵng', description: 'Warehouse 2')]),
];

/// Holds the value as an app does.
class _Held<T> extends StatefulWidget {
  const _Held(this.initial, this.builder, {this.changes});

  final T initial;
  final Widget Function(T value, ValueChanged<T> onChanged) builder;
  final List<T>? changes;

  @override
  State<_Held<T>> createState() => _HeldState<T>();
}

class _HeldState<T> extends State<_Held<T>> {
  late T value = widget.initial;

  @override
  Widget build(BuildContext context) => widget.builder(value, (next) {
    widget.changes?.add(next);
    setState(() => value = next);
  });
}

String _shown(WidgetTester tester) => tester.widget<EditableText>(find.byType(EditableText)).controller.text;

void main() {
  testWidgets('a placeholder that repeats the name of its field is not read again', (tester) async {
    for (final (field, name) in [
      (const IInput(label: 'Name', placeholder: 'Name'), 'IInput'),
      (const ITextarea(label: 'Name', placeholder: 'Name'), 'ITextarea'),
    ]) {
      await pumpIspa(tester, KeyedSubtree(key: ValueKey(name), child: field));
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect((data.label, data.hint), ('Name', ''), reason: name);
    }
  });

  testWidgets('textarea grows with its text and counts what a person sees', (tester) async {
    final changes = <String>[];
    await pumpIspa(
      tester,
      ITextarea(label: 'Note', autoSize: true, rows: 1, maxRows: 3, showCount: true, maxLength: 20, onChanged: changes.add),
    );
    final one = tester.getSize(find.byType(EditableText)).height;
    await tester.enterText(find.byType(EditableText), 'a\nb\n👍');
    await tester.pumpAndSettle();
    expect(tester.getSize(find.byType(EditableText)).height, closeTo(one * 3, 1));
    expect(find.text('5 / 20'), findsOneWidget);
    expect(changes.last, 'a\nb\n👍');
    await tester.enterText(find.byType(EditableText), 'x' * 30);
    expect(changes.last.length, 20);

    await expectAccessible(
      tester,
      () => const Column(
        children: [
          ITextarea(label: 'Note', placeholder: 'Write a note', showCount: true, maxLength: 200),
          SizedBox(height: 16),
          ITextarea(label: 'Wrong', initialValue: 'Text', status: IspaStatus.error),
          ITextarea(label: 'Off', initialValue: 'Text', enabled: false),
        ],
      ),
    );
  });

  testWidgets('number: typing reports numbers in range, leaving settles', (tester) async {
    final changes = <num?>[];
    final focus = FocusNode();
    addTearDown(focus.dispose);
    await pumpIspa(
      tester,
      _Held<num?>(
        2,
        (value, set) => IInputNumber(label: 'Amount', value: value, onChanged: set, max: 50, precision: 1, focusNode: focus),
        changes: changes,
      ),
    );
    expect(_shown(tester), '2.0');
    await tester.enterText(find.byType(EditableText), '1.25');
    await tester.pump();
    expect(changes, [1.3]);
    expect(_shown(tester), '1.25', reason: 'the typed text stays while the field has the focus');
    await tester.enterText(find.byType(EditableText), '80');
    await tester.pump();
    expect(changes, [1.3], reason: 'out of range is not reported while typing');
    focus.unfocus();
    await tester.pumpAndSettle();
    expect(changes.last, 50);
    expect(_shown(tester), '50.0');
    await tester.enterText(find.byType(EditableText), 'abc');
    focus.unfocus();
    await tester.pumpAndSettle();
    expect(_shown(tester), '50.0');
    await tester.enterText(find.byType(EditableText), '');
    await tester.testTextInput.receiveAction(TextInputAction.done);
    await tester.pumpAndSettle();
    expect(changes.last, isNull);
  });

  testWidgets('number: buttons step, repeat while held and stop at the limit; a screen reader adjusts it', (tester) async {
    final semantics = tester.ensureSemantics();
    final changes = <num?>[];
    await pumpIspa(
      tester,
      _Held<num?>(
        0,
        (value, set) => IInputNumber(label: 'Amount', value: value, onChanged: set, min: 0, max: 8),
        changes: changes,
      ),
    );
    await tester.tap(find.bySemanticsLabel('Decrease'));
    expect(changes, isEmpty);
    await tester.tap(find.bySemanticsLabel('Increase'));
    await tester.pump();
    expect(changes, [1]);
    var finger = await tester.startGesture(tester.getCenter(find.bySemanticsLabel('Increase')));
    await tester.pump(const Duration(milliseconds: 600));
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump(const Duration(milliseconds: 100));
    await finger.up();
    await tester.pump(const Duration(seconds: 1));
    expect(changes, [1, 2, 3, 4]);
    finger = await tester.startGesture(tester.getCenter(find.bySemanticsLabel('Increase')));
    for (var i = 0; i < 20; i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
    await finger.up();
    expect(changes.last, 8);
    expect(changes.length, 8);

    final node = tester.getSemantics(find.bySemanticsLabel('Amount'));
    expect(
      node,
      isSemantics(label: 'Amount', value: '8', increasedValue: '8', decreasedValue: '7', hasIncreaseAction: true, hasDecreaseAction: true),
    );
    node.owner!.performAction(node.id, SemanticsAction.decrease);
    await tester.pump();
    expect(changes.last, 7);
    semantics.dispose();
  });

  testWidgets('number: an app that keeps its value keeps it in the field, and the formatter shows it', (tester) async {
    await pumpIspa(tester, IInputNumber(label: 'Price', value: 5, onChanged: (_) {}, formatter: (value) => '$value đ'));
    expect(_shown(tester), '5 đ');
    await tester.tap(find.byType(EditableText));
    await tester.pump();
    expect(_shown(tester), '5');
    await tester.tap(find.bySemanticsLabel('Increase'));
    await tester.pumpAndSettle();
    expect(_shown(tester), '5');

    await expectAccessible(
      tester,
      () => Column(
        children: [
          IInputNumber(label: 'Amount', value: 3, onChanged: (_) {}),
          IInputNumber(
            label: 'Weight',
            value: null,
            placeholder: '0',
            onChanged: (_) {},
            addonAfter: const Text('kg'),
            status: IspaStatus.error,
          ),
          const IInputNumber(label: 'Off', value: 3, onChanged: null),
          IInputNumber(label: 'Plain', value: 3, onChanged: (_) {}, controls: false, size: IspaSize.sm),
        ],
      ),
    );
  });

  testWidgets('number: a unit beside it takes no room from the number, and the field fills a width that it is given', (tester) async {
    double room() => tester.getSize(find.byType(IspaEditableArea)).width;
    Widget weight({double? width}) => IInputNumber(
      label: 'Weight',
      value: 100,
      onChanged: (_) {},
      addonBefore: const Text('~'),
      addonAfter: const Text('kg'),
      width: width,
    );
    await pumpIspa(tester, IInputNumber(label: 'Weight', value: 100, onChanged: (_) {}));
    final alone = room();
    await pumpIspa(tester, weight());
    expect(room(), alone);
    await pumpIspa(tester, weight(width: 300));
    expect(tester.getSize(find.byType(IInputNumber)).width, 300);
    expect(room(), greaterThan(alone));
    await pumpIspa(tester, SizedBox(width: 200, child: weight()));
    expect(tester.getSize(find.byType(IInputNumber)).width, 200, reason: 'narrower than it likes, it shrinks and does not overflow');
    expect(tester.takeException(), isNull);
  });

  testWidgets('select: the sheet chooses one, keeps disabled ones, searches without diacritics', (tester) async {
    final semantics = tester.ensureSemantics();
    final changes = <String?>[];
    await pumpIspa(
      tester,
      _Held<String?>(
        null,
        (value, set) => ISelect(
          label: 'City',
          value: value,
          onChanged: set,
          options: _options,
          showSearch: true,
          allowClear: true,
          placeholder: 'Pick',
        ),
        changes: changes,
      ),
    );
    await tester.tap(find.text('Pick'));
    await tester.pumpAndSettle();
    expect(find.text('North'), findsOneWidget);
    await tester.tap(find.text('Hải Phòng'));
    await tester.pumpAndSettle();
    expect(changes, isEmpty);
    await tester.enterText(find.byType(EditableText), 'da nang');
    await tester.pumpAndSettle();
    expect(find.text('Hà Nội'), findsNothing);
    expect(find.text('North'), findsNothing);
    expect(
      tester.getSemantics(find.bySemanticsLabel('Đà Nẵng, Warehouse 2')),
      isSemantics(isButton: true, isInMutuallyExclusiveGroup: true),
    );
    await tester.tap(find.text('Đà Nẵng'));
    await tester.pumpAndSettle();
    expect(changes, ['dn']);
    expect(find.text('North'), findsNothing, reason: 'the sheet is closed');
    expect(tester.getSemantics(find.bySemanticsLabel('City')), isSemantics(label: 'City', value: 'Đà Nẵng', isButton: true));
    await tester.tap(find.bySemanticsLabel('Clear'));
    await tester.pumpAndSettle();
    expect(changes.last, isNull);
    semantics.dispose();
  });

  testWidgets('select: several stay open until Done, tags are counted', (tester) async {
    final changes = <List<String>>[];
    await pumpIspa(
      tester,
      _Held<List<String>>(
        const [],
        (values, set) =>
            ISelect.multiple(label: 'Cities', values: values, onChanged: set, options: _options, maxTagCount: 1, placeholder: 'Pick'),
        changes: changes,
      ),
    );
    await tester.tap(find.text('Pick'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Hà Nội'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Đà Nẵng'));
    await tester.pumpAndSettle();
    expect(changes.last, ['hn', 'dn']);
    await tester.tap(find.text('Done'));
    await tester.pumpAndSettle();
    expect(find.text('Done'), findsNothing);
    expect(find.text('Hà Nội'), findsOneWidget);
    expect(find.text('+1'), findsOneWidget);
  });

  testWidgets('select: the open sheet follows new options and opens at the chosen one', (tester) async {
    Widget select(List<ISelectEntry<int>> options, {bool loading = false}) =>
        ISelect<int>(label: 'Number', value: 150, onChanged: (_) {}, options: options, loading: loading);
    final many = [for (var i = 0; i < 300; i++) ISelectOption(i, 'Item $i')];
    await pumpIspa(tester, select(many), reducedMotion: true);
    await tester.tap(find.text('Item 150'));
    await tester.pumpAndSettle();
    expect(find.text('Item 150'), findsNWidgets(2));
    expect(find.text('Item 0'), findsNothing, reason: 'the list is built lazily');
    await pumpIspa(tester, select(const [], loading: true), reducedMotion: true);
    await tester.pump();
    await tester.pump();
    expect(find.text('No data'), findsNothing);
    await pumpIspa(tester, select(const []), reducedMotion: true);
    await tester.pumpAndSettle();
    expect(find.text('No data'), findsOneWidget);
    await pumpIspa(tester, const SizedBox(), reducedMotion: true);
    await tester.pumpAndSettle();
    expect(find.text('No data'), findsNothing, reason: 'a sheet without its field closes');
  });

  testWidgets('a tap anywhere in the box of a field starts the typing, not only a tap on its line of text', (tester) async {
    final fields = <Widget>[
      const IInput(label: 'Name'),
      const IInput(label: 'Site', prefix: Text('https://')),
      const ITextarea(label: 'Note'),
      IInputNumber(label: 'Stock', value: 3, controls: false, onChanged: (_) {}),
    ];
    for (final field in fields) {
      await pumpIspa(tester, field);
      final box = tester.getRect(find.byType(IspaFieldBox));
      for (final spot in [box.topCenter + const Offset(0, 3), box.bottomCenter - const Offset(0, 3), box.centerLeft + const Offset(4, 0)]) {
        await tester.tapAt(spot);
        await tester.pump();
        expect(tester.testTextInput.isVisible, isTrue, reason: '$field at $spot of $box');
        // Android hides the keyboard and leaves the focus: a second tap has to bring it back.
        tester.testTextInput.hide();
        await tester.tapAt(spot);
        await tester.pump();
        expect(tester.testTextInput.isVisible, isTrue, reason: '$field again at $spot of $box');
        FocusManager.instance.primaryFocus?.unfocus();
        await tester.pump();
        expect(tester.testTextInput.isVisible, isFalse);
      }
      await tester.pumpWidget(const SizedBox());
    }
    await pumpIspa(tester, const IInput(label: 'Name', enabled: false));
    await tester.tapAt(tester.getRect(find.byType(IspaFieldBox)).topCenter + const Offset(0, 3));
    await tester.pump();
    expect(tester.testTextInput.isVisible, isFalse, reason: 'a disabled field takes nothing');
  });

  testWidgets('a tap on the text puts the cursor there', (tester) async {
    await pumpIspa(tester, const IInput(label: 'Name', initialValue: 'Linen shirt'));
    final text = tester.getRect(find.byType(EditableText));
    await tester.tapAt(text.centerLeft + const Offset(1, 0));
    await tester.pumpAndSettle();
    expect(tester.widget<EditableText>(find.byType(EditableText)).controller.selection, const TextSelection.collapsed(offset: 0));
  });

  testWidgets('select: closing the sheet does not bring back the keyboard of the field before it', (tester) async {
    await pumpIspa(
      tester,
      Column(
        children: [
          const IInput(label: 'Name'),
          ISelect<String>(label: 'City', value: null, onChanged: (_) {}, options: _options),
        ],
      ),
    );
    await tester.showKeyboard(find.byType(EditableText));
    // The back button of Android hides the keyboard and leaves the focus in the field.
    tester.testTextInput.hide();
    expect(tester.testTextInput.isVisible, isFalse);
    await tester.tap(find.byType(ISelect<String>));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Hà Nội'));
    await tester.pumpAndSettle();
    expect(find.text('Hà Nội'), findsNothing);
    expect(tester.testTextInput.isVisible, isFalse);
  });

  testWidgets('select is accessible, closed and open', (tester) async {
    await expectAccessible(
      tester,
      () => Column(
        children: [
          ISelect<String>(label: 'City', value: null, placeholder: 'Pick', onChanged: (_) {}, options: _options),
          ISelect<String>(label: 'City', value: 'hn', onChanged: (_) {}, options: _options, status: IspaStatus.error),
          ISelect<String>.multiple(label: 'Cities', values: const ['hn', 'dn'], onChanged: (_) {}, options: _options),
          const ISelect<String>(label: 'Off', value: 'hn', onChanged: null, options: _options),
        ],
      ),
    );
    final semantics = tester.ensureSemantics();
    for (final dark in [false, true]) {
      await pumpIspa(
        tester,
        ISelect<String>.multiple(label: 'Cities', values: const ['hn'], onChanged: (_) {}, options: _options, showSearch: true),
        dark: dark,
        reducedMotion: true,
      );
      await tester.tap(find.byType(ISelect<String>));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
      await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
      await pumpIspa(tester, const SizedBox(), reducedMotion: true);
      await tester.pumpAndSettle();
    }
    await pumpIspa(
      tester,
      ISelect<String>.multiple(label: 'Cities', values: const ['hn'], onChanged: (_) {}, options: _options, showSearch: true),
      textScale: 2,
      size: const Size(320, 640),
    );
    await tester.tap(find.byType(ISelect<String>));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    semantics.dispose();
  });

  testWidgets('editable text: save, unchanged, required, Escape', (tester) async {
    final semantics = tester.ensureSemantics();
    final saved = <String>[];
    var cancelled = 0;
    await pumpIspa(tester, IEditableText(value: 'Spring sale', label: 'Name', onChanged: saved.add, onCancel: () => cancelled++));
    Future<void> edit() async {
      await tester.tap(find.bySemanticsLabel('Edit Name'));
      await tester.pumpAndSettle();
    }

    await edit();
    await tester.enterText(find.byType(EditableText), '  ');
    await tester.testTextInput.receiveAction(TextInputAction.done);
    await tester.pumpAndSettle();
    expect(find.text('This field cannot be empty'), findsOneWidget);
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(cancelled, 1);
    expect(saved, isEmpty);
    expect(find.text('Spring sale'), findsOneWidget);

    await edit();
    await tester.tap(find.bySemanticsLabel('Save'));
    await tester.pumpAndSettle();
    expect(saved, isEmpty);

    await edit();
    await tester.enterText(find.byType(EditableText), ' Summer sale ');
    await tester.tap(find.bySemanticsLabel('Save'));
    await tester.pumpAndSettle();
    expect(saved, ['Summer sale']);
    expect(find.text('Summer sale'), findsOneWidget);

    await edit();
    await tester.enterText(find.byType(EditableText), 'Autumn sale');
    await tester.tapAt(const Offset(200, 500));
    await tester.pumpAndSettle();
    expect(saved.last, 'Autumn sale', reason: 'leaving the field saves a changed text');
    semantics.dispose();
  });

  testWidgets('editable text: a save that takes time is busy and keeps its error', (tester) async {
    final semantics = tester.ensureSemantics();
    final saves = <Completer<String?>>[];
    final taken = <String>[];
    await pumpIspa(
      tester,
      IEditableText(value: 'Old', label: 'Name', onChanged: taken.add, onSave: (_) => (saves..add(Completer<String?>())).last.future),
    );
    await tester.tap(find.bySemanticsLabel('Edit Name'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(EditableText), 'New');
    await tester.tap(find.bySemanticsLabel('Save'));
    await tester.pump();
    await tester.tap(find.bySemanticsLabel('Saving…'));
    await tester.tap(find.bySemanticsLabel('Cancel'));
    await tester.pump();
    expect(saves.length, 1);
    saves.last.complete('That name is taken');
    await tester.pumpAndSettle();
    expect(find.text('That name is taken'), findsOneWidget);
    expect(_shown(tester), 'New');
    await tester.testTextInput.receiveAction(TextInputAction.done);
    await tester.pump();
    saves.last.completeError(StateError('offline'));
    await tester.pumpAndSettle();
    expect(find.text('Could not save'), findsOneWidget);
    await tester.testTextInput.receiveAction(TextInputAction.done);
    await tester.pump();
    saves.last.complete(null);
    await tester.pumpAndSettle();
    expect(taken, ['New']);
    expect(find.byType(EditableText), findsNothing);
    semantics.dispose();

    await expectAccessible(
      tester,
      () => const Column(
        children: [
          IEditableText(value: 'A rather long project name that has to wrap', label: 'Name'),
          IEditableText(value: '', label: 'Title', placeholder: 'No title'),
          IEditableText(value: 'Read only', label: 'Code', readOnly: true),
        ],
      ),
    );
    await pumpIspa(
      tester,
      const IEditableText(value: 'Old', label: 'Name'),
      textScale: 2,
      size: const Size(320, 640),
    );
    await tester.tap(find.byType(IspaPressable));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
  });
}
