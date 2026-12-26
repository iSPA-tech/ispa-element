import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class InputExample extends StatefulWidget {
  const InputExample({super.key});

  @override
  State<InputExample> createState() => _InputExampleState();
}

class _InputExampleState extends State<InputExample> {
  String _query = '';

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 12,
    children: [
      IInput(
        label: 'Search orders',
        placeholder: 'Order number or customer',
        search: true,
        allowClear: true,
        onChanged: (value) => setState(() => _query = value),
      ),
      Text(_query.isEmpty ? 'Showing all orders' : 'Results for "$_query"'),
      const IFormItem(label: 'Password', child: IInput(password: true)),
    ],
  );
}
