import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class InputNumberExample extends StatefulWidget {
  const InputNumberExample({super.key});

  @override
  State<InputNumberExample> createState() => _InputNumberExampleState();
}

class _InputNumberExampleState extends State<InputNumberExample> {
  num? _quantity = 2;

  @override
  Widget build(BuildContext context) => IFormItem(
    label: 'Quantity',
    help: 'At most 20 for each order.',
    child: IInputNumber(value: _quantity, min: 1, max: 20, onChanged: (value) => setState(() => _quantity = value)),
  );
}
