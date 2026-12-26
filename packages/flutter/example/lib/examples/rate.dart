import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class RateExample extends StatefulWidget {
  const RateExample({super.key});

  @override
  State<RateExample> createState() => _RateExampleState();
}

class _RateExampleState extends State<RateExample> {
  double _rating = 3.5;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 8,
    children: [
      IRate(label: 'Your rating', value: _rating, allowHalf: true, onChanged: (value) => setState(() => _rating = value)),
      // Without onChanged it only shows a score.
      const IRate(value: 4.5, size: IspaSize.sm),
    ],
  );
}
