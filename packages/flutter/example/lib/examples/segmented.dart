import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

const _ranges = [
  ISegmentedOption(value: 'day', label: 'Day'),
  ISegmentedOption(value: 'week', label: 'Week'),
  ISegmentedOption(value: 'month', label: 'Month'),
];

class SegmentedExample extends StatefulWidget {
  const SegmentedExample({super.key});

  @override
  State<SegmentedExample> createState() => _SegmentedExampleState();
}

class _SegmentedExampleState extends State<SegmentedExample> {
  String _range = 'week';

  @override
  Widget build(BuildContext context) =>
      ISegmented<String>(label: 'Sales by', options: _ranges, value: _range, onChanged: (value) => setState(() => _range = value));
}
