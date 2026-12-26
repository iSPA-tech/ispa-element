import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class FormItemExample extends StatefulWidget {
  const FormItemExample({super.key});

  @override
  State<FormItemExample> createState() => _FormItemExampleState();
}

class _FormItemExampleState extends State<FormItemExample> {
  String _name = '';

  @override
  Widget build(BuildContext context) => IFormItem(
    label: 'Customer name',
    required: true,
    help: 'As it is printed on the invoice.',
    error: _name.length > 40 ? 'At most 40 characters.' : null,
    child: IInput(onChanged: (value) => setState(() => _name = value)),
  );
}
