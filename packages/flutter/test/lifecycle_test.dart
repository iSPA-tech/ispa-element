import 'dart:async';

import 'package:flutter/services.dart';
import 'package:ispa_element/src/components/i_button.dart';
import 'package:ispa_element/src/components/i_checkbox.dart';
import 'package:ispa_element/src/components/i_editable_text.dart';
import 'package:ispa_element/src/components/i_form_item.dart';
import 'package:ispa_element/src/components/i_input.dart';
import 'package:ispa_element/src/components/i_input_number.dart';
import 'package:ispa_element/src/components/i_range_picker.dart';
import 'package:ispa_element/src/components/i_select.dart';

import 'harness.dart';

// Forms, input methods, a search on a server and the life of an app around the controls.

String _shown(WidgetTester tester) => tester.widget<EditableText>(find.byType(EditableText).first).controller.text;

Future<void> _tap(WidgetTester tester, Finder finder) async {
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('a rule of the app sees 0, false and an empty list as they are', (tester) async {
    final form = GlobalKey<FormState>();
    num? seats = 0;
    var agreed = false;
    var days = <String>[];
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) => Form(
          key: form,
          child: Column(
            children: [
              IFormItem(
                label: 'Seats',
                validator: () => seats == null ? 'Seats missing' : null,
                child: IInputNumber(value: seats, onChanged: (value) => setState(() => seats = value)),
              ),
              IFormItem(
                label: 'Agree',
                validator: () => agreed ? null : 'Agree missing',
                child: ICheckbox(value: agreed, onChanged: (value) => setState(() => agreed = value), child: const Text('I agree')),
              ),
              IFormItem(
                label: 'Days',
                validator: () => days.isEmpty ? 'Days missing' : null,
                child: ICheckboxGroup<String>(
                  options: const [ICheckboxOption(value: 'mon', label: 'Monday')],
                  value: days,
                  onChanged: (value) => setState(() => days = value),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    expect(form.currentState!.validate(), isFalse);
    await tester.pumpAndSettle();
    expect(find.text('Seats missing'), findsNothing);
    expect(find.text('Agree missing'), findsOneWidget);
    expect(find.text('Days missing'), findsOneWidget);
    await _tap(tester, find.text('I agree'));
    await _tap(tester, find.text('Monday'));
    expect(find.textContaining('missing'), findsNothing);
    expect(form.currentState!.validate(), isTrue);
  });

  testWidgets('code that sends a form without a tap leaves the field first', (tester) async {
    final form = GlobalKey<FormState>();
    final seen = <num?>[];
    num? seats = 5;
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) => Form(
          key: form,
          child: IFormItem(
            label: 'Seats',
            validator: () {
              seen.add(seats);
              return null;
            },
            child: IInputNumber(value: seats, max: 50, onChanged: (value) => setState(() => seats = value)),
          ),
        ),
      ),
    );
    await tester.enterText(find.byType(EditableText), '99');
    await tester.pump();
    // A shortcut or a timer takes no focus from the field, so the page still holds the last number in range.
    form.currentState!.validate();
    expect(seen.last, isNot(50));
    FocusManager.instance.primaryFocus!.unfocus();
    await tester.pump();
    form.currentState!.validate();
    expect(seen.last, 50);
    expect(_shown(tester), '50');
  });

  testWidgets('Vietnamese that is being composed survives a rebuild of the page', (tester) async {
    final heard = <String>[];
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) => IInput(label: 'Name', onChanged: (text) => setState(() => heard.add(text))),
      ),
    );
    await tester.showKeyboard(find.byType(EditableText));
    for (final (text, start) in [('Nguye', 0), ('Nguyê', 0), ('Nguyễ', 0), ('Nguyễn', 0), ('Nguyễn Thị', 7)]) {
      final value = TextEditingValue(
        text: text,
        selection: TextSelection.collapsed(offset: text.length),
        composing: TextRange(start: start, end: text.length),
      );
      tester.testTextInput.updateEditingValue(value);
      await tester.pump();
      expect(tester.widget<EditableText>(find.byType(EditableText)).controller.value, value);
    }
    expect(heard.last, 'Nguyễn Thị');
  });

  testWidgets('a number with a minus is reported when it is one', (tester) async {
    final heard = <num?>[];
    num? value = 2;
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) =>
            IInputNumber(label: 'Degrees', value: value, onChanged: (next) => setState(() => heard.add(value = next))),
      ),
    );
    for (final text in ['-', '-0', '-0,', '-0,5']) {
      await tester.enterText(find.byType(EditableText), text);
      await tester.pump();
      expect(_shown(tester), text);
    }
    expect(heard, [0, -0.5]);
  });

  testWidgets('a late list does not change what was pressed, and a chosen option that is not in it stays', (tester) async {
    ISelectOption<String> option(String name) => ISelectOption(name.toLowerCase(), name);
    var options = [option('Anna'), option('An')];
    String? value = 'bob';
    late StateSetter set;
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) {
          set = setState;
          return ISelect<String>(
            label: 'Reader',
            value: value,
            options: options,
            showSearch: true,
            filterOption: false,
            onSearch: (_) {},
            onChanged: (next) => setState(() => value = next),
          );
        },
      ),
    );
    await _tap(tester, find.byType(ISelect<String>));
    expect(value, 'bob');
    // The list of another query arrives between the finger that comes down and the one that goes up.
    final finger = await press(tester, find.text('An'));
    set(() => options = [option('Binh'), option('Bao')]);
    await tester.pump();
    await finger.up();
    await tester.pumpAndSettle();
    expect(value, isIn(['bob', 'an']), reason: 'never the row that took its place');
  });

  testWidgets('an app in the background saves nothing and keeps the edit', (tester) async {
    addTearDown(() => tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed));
    final saved = <String>[];
    await pumpIspa(
      tester,
      IEditableText(
        label: 'Name',
        value: 'Anna',
        onSave: (text) {
          saved.add(text);
          return null;
        },
      ),
    );
    await _tap(tester, find.bySemanticsLabel('Edit Name'));
    await tester.enterText(find.byType(EditableText), 'Anne');
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pump();
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();
    expect(saved, isEmpty);
    expect(_shown(tester), 'Anne');
  });

  testWidgets('turning the phone keeps a half-typed number and the draft of a range', (tester) async {
    num? value = 5;
    IDateRange? range = IDateRange(DateTime(2026, 12, 7), DateTime(2026, 12, 20));
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) => Column(
          children: [
            IInputNumber(label: 'Seats', value: value, max: 10, onChanged: (next) => setState(() => value = next)),
            IRangePicker(label: 'Sale', value: range, onChanged: (next) => setState(() => range = next)),
          ],
        ),
      ),
    );
    await tester.enterText(find.byType(EditableText), '99');
    tester.view.physicalSize = const Size(844, 390);
    await tester.pumpAndSettle();
    expect((_shown(tester), value), ('99', 5));
    tester.view.physicalSize = const Size(390, 844);
    await tester.pumpAndSettle();
    await _tap(tester, find.byType(IRangePicker));
    expect(value, 10);
    await _tap(tester, find.byKey(const ValueKey('2026-12-15')));
    tester.view.physicalSize = const Size(844, 600);
    await tester.pumpAndSettle();
    tester.view.physicalSize = const Size(390, 844);
    await tester.pumpAndSettle();
    await _tap(tester, find.byKey(const ValueKey('2026-12-18')));
    await _tap(tester, find.text('OK'));
    expect(range, IDateRange(DateTime(2026, 12, 15), DateTime(2026, 12, 18)));
  });

  testWidgets('fields that change their order keep what is typed with keys', (tester) async {
    var order = ['a', 'b'];
    late StateSetter set;
    final values = <String, num?>{'a': 1, 'b': 2};
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) {
          set = setState;
          return Column(
            children: [
              for (final id in order)
                IInputNumber(
                  key: ValueKey(id),
                  label: id,
                  value: values[id],
                  max: 10,
                  onChanged: (next) => setState(() => values[id] = next),
                ),
            ],
          );
        },
      ),
    );
    await tester.enterText(find.byType(EditableText).first, '99');
    set(() => order = ['b', 'a']);
    await tester.pump();
    expect(tester.widgetList<EditableText>(find.byType(EditableText)).map((field) => field.controller.text), ['2', '99']);
    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pumpAndSettle();
    expect(values, {'a': 10, 'b': 2});
  });

  testWidgets('a button that waits for its app does not run twice once the app says that it loads', (tester) async {
    final work = Completer<void>();
    var runs = 0;
    var loading = false;
    await pumpIspa(
      tester,
      StatefulBuilder(
        builder: (context, setState) => IButton(
          loading: loading,
          onPressed: () async {
            runs++;
            setState(() => loading = true);
            await work.future;
            setState(() => loading = false);
          },
          child: const Text('Send'),
        ),
      ),
    );
    await tester.tap(find.text('Send'));
    await tester.pump();
    await tester.tap(find.text('Send'));
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(runs, 1);
    work.complete();
    await tester.pumpAndSettle();
    await tester.tap(find.text('Send'));
    await tester.pumpAndSettle();
    expect(runs, 2);
  });
}
