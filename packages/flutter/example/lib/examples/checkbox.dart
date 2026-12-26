import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class CheckboxExample extends StatefulWidget {
  const CheckboxExample({super.key});

  @override
  State<CheckboxExample> createState() => _CheckboxExampleState();
}

class _CheckboxExampleState extends State<CheckboxExample> {
  bool _receipt = true;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      ICheckbox(value: _receipt, onChanged: (value) => setState(() => _receipt = value), child: const Text('Send the receipt by email')),
      // Without onChanged the box is disabled.
      const ICheckbox(value: true, onChanged: null, child: Text('Accept the store terms')),
    ],
  );
}
