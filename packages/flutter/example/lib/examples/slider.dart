import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class SliderExample extends StatefulWidget {
  const SliderExample({super.key});

  @override
  State<SliderExample> createState() => _SliderExampleState();
}

class _SliderExampleState extends State<SliderExample> {
  double _discount = 35;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Text('Discount: ${_discount.round()}%'),
      // The label is what a screen reader says.
      ISlider(label: 'Discount', value: _discount, max: 70, step: 5, onChanged: (value) => setState(() => _discount = value)),
    ],
  );
}
