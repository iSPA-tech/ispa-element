import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

const _delivery = [
  IRadioOption(value: 'standard', label: 'Standard delivery', description: 'Three to five working days', extra: '\$4'),
  IRadioOption(value: 'express', label: 'Express delivery', description: 'The next working day', extra: '\$12'),
];

class RadioGroupExample extends StatefulWidget {
  const RadioGroupExample({super.key});

  @override
  State<RadioGroupExample> createState() => _RadioGroupExampleState();
}

class _RadioGroupExampleState extends State<RadioGroupExample> {
  String _method = 'standard';

  @override
  Widget build(BuildContext context) => IRadioGroup<String>(
    label: 'Delivery',
    // IRadioOptionType.button gives a compact row, the default a plain list.
    optionType: IRadioOptionType.card,
    options: _delivery,
    value: _method,
    onChanged: (value) => setState(() => _method = value),
  );
}
