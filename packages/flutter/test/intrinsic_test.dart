import 'package:ispa_element/ispa_element.dart';

import 'harness.dart';

/// Every component that does not lay itself out by the width it gets. A Material dialog or menu, and a row of equal height, ask for the
/// natural size of what they hold before they lay it out.
final _components = <String, Widget Function()>{
  'IAlert': () => const IAlert(title: Text('Saved'), child: Text('All changes are kept.')),
  'IAvatar': () => const IAvatar(alt: 'An Phan'),
  'IBadge': () => const IBadge(child: Text('New')),
  'IButton': () => IButton(onPressed: () {}, child: const Text('Save')),
  'ICard': () => ICard(
    title: const Text('Order'),
    extra: IButton(onPressed: () {}, child: const Text('Open')),
    child: const Text('Two lines'),
  ),
  'ICheckbox': () => ICheckbox(value: true, onChanged: (_) {}, child: const Text('Agree')),
  'ICheckboxGroup': () => ICheckboxGroup<int>(
    options: const [ICheckboxOption(value: 1, label: 'One')],
    value: const [1],
    onChanged: (_) {},
  ),
  'IChipGroup': () => IChipGroup<int>(
    label: 'Kind',
    options: const [IChipOption(value: 1, label: 'One')],
    value: 1,
    onChanged: (_) {},
  ),
  'IDatePicker': () => IDatePicker(value: DateTime(2026, 12, 10), onChanged: (_) {}),
  'IDivider': () => const IDivider(child: Text('or')),
  'IEmpty': () => const IEmpty(),
  'IFormItem': () => const IFormItem(label: 'Name', help: 'As on the card', child: IInput()),
  'IInput': () => const IInput(placeholder: 'Name'),
  'IInputNumber': () => IInputNumber(value: 2, onChanged: (_) {}),
  'IProgress': () => const IProgress(percent: 40),
  'IRadioGroup': () => IRadioGroup<int>(
    options: const [IRadioOption(value: 1, label: 'One')],
    value: 1,
    onChanged: (_) {},
  ),
  'IRate': () => IRate(value: 3, onChanged: (_) {}),
  'IRate without a handler': () => const IRate(value: 3, onChanged: null),
  'ISegmented': () => ISegmented<int>(
    options: const [ISegmentedOption(value: 1, label: 'One')],
    value: 1,
    onChanged: (_) {},
  ),
  'ISelect': () => ISelect<int>(options: const [ISelectOption(1, 'One')], value: 1, onChanged: (_) {}),
  'ISkeleton': () => const ISkeleton(),
  'ISlider': () => ISlider(value: 40, onChanged: (_) {}),
  'ISpin': () => const ISpin(),
  'IStatTile': () => const IStatTile(label: 'Orders', value: 12),
  'ISwitch': () => ISwitch(value: true, title: 'Remind me', desc: 'Every day', onChanged: (_) {}),
  'ITabs': () => ITabs<int>(
    items: const [
      ITabItem(value: 1, label: 'One'),
      ITabItem(value: 2, label: 'Two'),
    ],
  ),
  'ITextarea': () => const ITextarea(),
  'ITimePicker': () => ITimePicker(value: const ITime(9, 30), onChanged: (_) {}),
};

void main() {
  for (final MapEntry(key: name, value: build) in _components.entries) {
    testWidgets('$name can stand where its natural size is asked', (tester) async {
      await pumpIspa(
        tester,
        IntrinsicHeight(
          child: Row(children: [Expanded(child: build())]),
        ),
        reducedMotion: true,
      );
      expect(tester.takeException(), isNull, reason: 'in a row of equal height');
      await pumpIspa(
        tester,
        Center(
          child: IntrinsicWidth(child: SizedBox(width: 280, child: build())),
        ),
        reducedMotion: true,
      );
      expect(tester.takeException(), isNull, reason: 'in a dialog of fixed width');
      await pumpIspa(tester, Center(child: IntrinsicWidth(child: build())), reducedMotion: true);
      expect(tester.takeException(), isNull, reason: 'in a dialog as wide as its content');
    });
  }
}
