import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

const _categories = [
  IChipOption(value: 'all', label: 'All', count: 48),
  IChipOption(value: 'coffee', label: 'Coffee', count: 12),
  IChipOption(value: 'tea', label: 'Tea', count: 9),
  IChipOption(value: 'bakery', label: 'Bakery', count: 27),
];

class ChipGroupExample extends StatefulWidget {
  const ChipGroupExample({super.key});

  @override
  State<ChipGroupExample> createState() => _ChipGroupExampleState();
}

class _ChipGroupExampleState extends State<ChipGroupExample> {
  String _category = 'coffee';

  @override
  Widget build(BuildContext context) => IChipGroup<String>(
    label: 'Category',
    options: _categories,
    value: _category,
    onChanged: (value) => setState(() => _category = value),
  );
}
