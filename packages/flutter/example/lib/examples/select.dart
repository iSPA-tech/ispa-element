import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

const _cities = <ISelectEntry<String>>[
  ISelectOption('hn', 'Hanoi'),
  ISelectOption('dn', 'Da Nang', description: 'Warehouse 2'),
  ISelectOption('hcm', 'Ho Chi Minh City'),
  ISelectOption('ct', 'Can Tho'),
];

class SelectExample extends StatefulWidget {
  const SelectExample({super.key});

  @override
  State<SelectExample> createState() => _SelectExampleState();
}

class _SelectExampleState extends State<SelectExample> {
  String? _from;
  List<String> _areas = const ['hn'];

  @override
  Widget build(BuildContext context) => Column(
    spacing: 12,
    children: [
      ISelect<String>(
        label: 'Ship from',
        placeholder: 'Choose a city',
        options: _cities,
        value: _from,
        onChanged: (value) => setState(() => _from = value),
      ),
      ISelect<String>.multiple(
        label: 'Delivery areas',
        options: _cities,
        showSearch: true,
        values: _areas,
        onChanged: (values) => setState(() => _areas = values),
      ),
    ],
  );
}
