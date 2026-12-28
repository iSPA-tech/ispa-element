import 'package:flutter/foundation.dart' show defaultTargetPlatform;
import 'package:ispa_element/ispa_element.dart';

import 'harness.dart';

/// iOS and macOS do not read the state of a radio button to a screen reader, only that something is selected. Every control
/// that asks for one of several has to say so there, and may not say it a second time elsewhere.
void main() {
  const options = ['a', 'b'];

  final controls = <String, Widget Function(ValueChanged<Object?>)>{
    'IRadio': (change) => Column(
      children: [for (final value in options) IRadio<String>(value: value, groupValue: 'a', label: value, onChanged: change)],
    ),
    for (final type in IRadioOptionType.values)
      'IRadioGroup ${type.name}': (change) => IRadioGroup<String>(
        value: 'a',
        optionType: type,
        options: [for (final value in options) IRadioOption(value: value, label: value)],
        onChanged: change,
      ),
    'ISegmented': (change) => ISegmented<String>(
      value: 'a',
      options: [for (final value in options) ISegmentedOption(value: value, label: value)],
      onChanged: change,
    ),
    'IChipGroup': (change) => IChipGroup<String>(
      label: 'group',
      value: 'a',
      options: [for (final value in options) IChipOption(value: value, label: value)],
      onChanged: change,
    ),
    'IListItem': (change) => IList(
      children: [for (final value in options) IListItem(title: value, selected: value == 'a', onPressed: () => change(value))],
    ),
  };

  for (final MapEntry(key: name, value: build) in controls.entries) {
    testWidgets('$name tells a screen reader which one is chosen', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpIspa(tester, SizedBox(width: 360, child: build((_) {})));
      final apple = defaultTargetPlatform == TargetPlatform.iOS;
      for (final value in options) {
        expect(
          tester.getSemantics(find.bySemanticsLabel(value)),
          isSemantics(
            isInMutuallyExclusiveGroup: true,
            hasCheckedState: true,
            isChecked: value == 'a',
            hasSelectedState: apple,
            isSelected: apple && value == 'a',
          ),
        );
      }
      semantics.dispose();
    }, variant: const TargetPlatformVariant({TargetPlatform.android, TargetPlatform.iOS}));
  }
}
