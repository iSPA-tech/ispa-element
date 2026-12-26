import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class RatingSummaryExample extends StatefulWidget {
  const RatingSummaryExample({super.key});

  @override
  State<RatingSummaryExample> createState() => _RatingSummaryExampleState();
}

class _RatingSummaryExampleState extends State<RatingSummaryExample> {
  int? _star;

  @override
  Widget build(BuildContext context) => IRatingSummary(
    average: 4.5,
    count: 214,
    distribution: const {5: 150, 4: 44, 3: 12, 2: 5, 1: 3},
    filterable: true,
    value: _star,
    onChanged: (star) => setState(() => _star = star),
  );
}
